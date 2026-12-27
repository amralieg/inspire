#!/usr/bin/env python3
"""REQ-1530: with no green dev CI run, no row may be closed on CI evidence.

  ci_proof_gate.py --runs RUNS.json --ledger LEDGER.md [--min-runs 200]

RUNS.json is the list `gh run list --branch dev --limit 200 --json conclusion` printed. When it holds at least --min-runs runs and none
succeeded, every DONE row whose evidence cites CI and names no live walk is printed as `VIOLATION <id>`; exit 1. Otherwise exit 0.
"""
import argparse
import json
import re
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from dev_ci_green import has_green

ROW = re.compile(r"^\|\s*(REQ-[\w-]+)\s*\|(.*)$")
CI = re.compile(r"\b(CI|workflow|github actions)\b", re.I)
WALK = re.compile(r"\bwalk(ed)?\b", re.I)


def ci_only_done_rows(text):
    found = []
    for line in text.splitlines():
        m = ROW.match(line)
        if not m:
            continue
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if len(cells) > 3 and cells[3].upper() == "DONE" and CI.search(line) and not WALK.search(line):
            found.append(m.group(1))
    return found


def violations(runs, ledger_text, min_runs=200):
    return [] if len(runs) < min_runs or has_green(runs) else ci_only_done_rows(ledger_text)


def main(argv):
    ap = argparse.ArgumentParser()
    ap.add_argument("--runs", required=True)
    ap.add_argument("--ledger", required=True)
    ap.add_argument("--min-runs", type=int, default=200)
    a = ap.parse_args(argv)
    runs = json.load(open(a.runs))
    rows = violations(runs, open(a.ledger, encoding="utf-8").read(), a.min_runs)
    for row in rows:
        print("VIOLATION %s closed on CI evidence while dev CI has no green run in its last %d runs" % (row, len(runs)))
    return 1 if rows else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
