import argparse
import re
import subprocess
import sys

STALE = ("OPEN", "BUILDING")
ID = re.compile(r"(?<![A-Za-z0-9-])([A-Z][A-Z0-9]*)-0*([0-9]+|[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*)(?![A-Za-z0-9-])")
CLAIM = re.compile(r"\b(FIXED|DONE-ALREADY)\b")


def key(prefix, rest):
    return f"{prefix}-{rest}"


def ids_in(text):
    return {key(m.group(1), m.group(2)) for m in ID.finditer(text)}


def stale_rows(text):
    out = {}
    for line in text.splitlines():
        cells = [c.strip() for c in line.strip().strip("|").split("|")] if line.startswith("| ") else []
        if len(cells) > 3 and cells[3] in STALE:
            found = ID.fullmatch(cells[0])
            if found:
                out[key(found.group(1), found.group(2))] = cells[0]
    return out


CLOSED = ("OUT", "SUPERSEDED")
SETTLED = ("DONE", "DEV")
DIRECTIVE = re.compile(r"(?<![A-Za-z0-9-])D-[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*")
AMR_DIRECTIVE = re.compile(r"D-(?:G?[0-9]+-)?[0-9]+")
REQ_REF = re.compile(r"(?<![A-Za-z0-9-])REQ-0*([0-9]+)(?![A-Za-z0-9-])")


def table_rows(text):
    for line in text.splitlines():
        cells = [c.strip() for c in line.strip().strip("|").split("|")] if line.startswith("| ") else []
        if len(cells) > 3 and ID.fullmatch(cells[0]):
            yield cells


def uncited_closed(text):
    rows = list(table_rows(text))
    states = {key(*ID.fullmatch(r[0]).groups()): r[3] for r in rows}
    out = []
    for r in rows:
        if r[3] not in CLOSED:
            continue
        body = " | ".join(r[1:])
        refs = {"REQ-" + m.group(1) for m in REQ_REF.finditer(body)}
        named = {d for d in DIRECTIVE.findall(body) if AMR_DIRECTIVE.fullmatch(d) or d in states}
        if not named and not any(states.get(k) in SETTLED for k in refs):
            out.append(r[0])
    return out


def result_ids(text):
    found = set()
    for line in text.splitlines():
        if CLAIM.search(line):
            found |= ids_in(line)
    return found


def lagging(ledger_text, subjects, results_text=""):
    merged = ids_in("\n".join(subjects)) | result_ids(results_text)
    return sorted(raw for k, raw in stale_rows(ledger_text).items() if k in merged)


def git_subjects(ref, base, repo):
    spans = [ref] + ([f"{base}..{ref}"] if base else [])
    out = []
    for span in spans:
        out += subprocess.run(["git", "-C", repo, "log", "--format=%s", span], capture_output=True, text=True, check=True).stdout.splitlines()
    return out


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--ledger", default="docs/requirements/ledger.md")
    ap.add_argument("--ref", default="HEAD")
    ap.add_argument("--base", default="")
    ap.add_argument("--repo", default=".")
    ap.add_argument("--results", default="")
    args = ap.parse_args(argv)
    with open(args.ledger) as f:
        ledger = f.read()
    results = open(args.results).read() if args.results else ""
    ids = lagging(ledger, git_subjects(args.ref, args.base, args.repo), results)
    uncited = uncited_closed(ledger)
    for i in ids:
        print(i)
    print(f"lagging ids: {len(ids)}")
    for i in uncited:
        print(f"uncited {i}")
    print(f"uncited OUT or SUPERSEDED rows: {len(uncited)}")
    return 1 if ids or uncited else 0


if __name__ == "__main__":
    sys.exit(main())
