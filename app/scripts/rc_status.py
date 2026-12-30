import argparse
import csv
import datetime
import pathlib
import re
import subprocess
import sys

OPEN = {"OPEN", "BUILDING", "LOCAL", "DEV", "BLOCKED"}
STATES = OPEN | {"DONE", "OUT", "SUPERSEDED"}
LIST_ROW = re.compile(r"^- ([A-Za-z0-9_-]+) \| ([^|]*) \| ([A-Z]+) \|")
ROOT = pathlib.Path(__file__).resolve().parents[2]
DOCS = ROOT / "app" / "docs" / "requirements"


def git(repo, *args):
    return subprocess.run(["git", "-C", str(repo), *args], capture_output=True, text=True)


def parse_row(line):
    m = LIST_ROW.match(line)
    if m:
        return m.group(1), m.group(3), m.start(3), m.end(3)
    if line.startswith("| ") and not line.startswith("| REQ |"):
        cells = line.split("|")
        if len(cells) > 5 and cells[4].strip() in STATES and cells[1].strip():
            start = len("|".join(cells[:4])) + 1
            tok = cells[4]
            lead = len(tok) - len(tok.lstrip())
            s = start + lead
            return cells[1].strip(), cells[4].strip(), s, s + len(tok.strip())
    return None


def load_proofs(path):
    p = pathlib.Path(path)
    if not p.exists():
        return {}
    with p.open(newline="") as fh:
        return {r["REQ"]: r for r in csv.DictReader(fh, delimiter="\t") if r.get("REQ")}


def proven(proof, repo, dev_ref):
    if not proof:
        return False
    sha = (proof.get("merged_sha") or "").strip()
    tag = (proof.get("tag") or "").strip()
    if not sha or not (proof.get("ci_run_id") or "").strip() or not (proof.get("walk_run_id") or "").strip() or not tag:
        return False
    if git(repo, "merge-base", "--is-ancestor", sha, dev_ref).returncode != 0:
        return False
    out = git(repo, "tag", "--contains", sha, "--list", tag)
    return out.returncode == 0 and tag in out.stdout.split()


def compute(lines, proofs, repo, dev_ref, scope=None):
    rows = []
    for i, line in enumerate(lines):
        r = parse_row(line)
        if not r:
            continue
        rid, state, s, e = r
        new = state
        if state == "DONE" and (scope is None or rid in scope) and not proven(proofs.get(rid), repo, dev_ref):
            new = "DEV"
        rows.append((i, rid, state, new, s, e))
    return rows


def scope_ids(path):
    p = pathlib.Path(path)
    if not p.exists():
        return []
    ids = []
    for line in p.read_text().splitlines():
        if line.startswith("---"):
            break
        if line.strip():
            ids.append(line.strip())
    return ids


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--write", action="store_true")
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--ledger", default=str(DOCS / "ledger.md"))
    ap.add_argument("--proofs", default=str(DOCS / "rc_proofs.tsv"))
    ap.add_argument("--scope", default=str(DOCS / "rc1_scope.txt"))
    ap.add_argument("--repo", default=str(ROOT))
    ap.add_argument("--dev-ref", default="origin/dev")
    a = ap.parse_args(argv)
    path = pathlib.Path(a.ledger)
    lines = path.read_text().split("\n")
    ids = scope_ids(a.scope)
    rows = compute(lines, load_proofs(a.proofs), a.repo, a.dev_ref, set(ids))
    changed = [r for r in rows if r[2] != r[3]]
    if a.check:
        for r in changed:
            print(f"{r[1]} says {r[2]} computes {r[3]}")
        return 1 if changed else 0
    if a.write:
        for i, _, _, new, s, e in changed:
            lines[i] = lines[i][:s] + new + lines[i][e:]
        path.write_text("\n".join(lines))
        print(f"rewrote {len(changed)} rows")
        return 0
    computed = {r[1]: r[3] for r in rows}
    done = [i for i in ids if computed.get(i) == "DONE"]
    print(f"RC-1 {len(done)}/{len(ids)} DONE")
    states = [c[4].strip() for c in (ln.split("|") for ln in lines if ln.startswith("| REQ-")) if len(c) > 4]
    states = [x for x in states if x]
    total = len(states)
    opened = sum(1 for x in states if x.split()[0] in OPEN)
    sha = git(a.repo, "log", "-1", "--format=%h", "--", a.ledger).stdout.strip()
    now = (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=2)).strftime("%Y-%m-%d %H:%M")
    print(f"SCOPE: {opened}/{total} open in app/docs/requirements/ledger.md@{sha}, counted {now} UTC+2")
    for i in ids:
        if computed.get(i) != "DONE":
            print(f"NOT DONE {i} {computed.get(i, 'MISSING')}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
