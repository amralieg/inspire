#!/usr/bin/env python3
"""REQ-1286: a relayed walk report names no FAIL row that lacks a ledger issue row.

  walk_relay_gate.py --report REPORT.txt --issues ISSUES.txt

ISSUES.txt lists the REQ ids that have a ledger issue row, one per line. Each REQ id in a FAIL clause of the report (clauses split on ;)
that is not listed is printed as `VIOLATION REQ-n`; exit 1. Otherwise exit 0.
"""
import argparse
import re
import sys


def unrecorded(report, issues):
    failed = [i for c in re.split(r"[;\n]", report) if "FAIL" in c for i in re.findall(r"REQ-\d+", c)]
    return [i for i in dict.fromkeys(failed) if i not in issues]


def main(argv):
    ap = argparse.ArgumentParser()
    ap.add_argument("--report", required=True)
    ap.add_argument("--issues", required=True)
    a = ap.parse_args(argv)
    found = unrecorded(open(a.report).read(), open(a.issues).read().split())
    for row in found:
        print("VIOLATION %s is reported FAIL with no ledger issue row; record it first" % row)
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
