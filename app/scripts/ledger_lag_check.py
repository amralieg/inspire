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
    for i in ids:
        print(i)
    print(f"lagging ids: {len(ids)}")
    return 1 if ids else 0


if __name__ == "__main__":
    sys.exit(main())
