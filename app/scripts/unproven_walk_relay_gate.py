#!/usr/bin/env python3
"""REQ-1278: a relayed DONE walk report that names an unproven requirement names a logged issue id with its severity.

  unproven_walk_relay_gate.py --report REPORT.txt

A report line with DONE and `unproven` that lacks `ISS-<id> <Low|Medium|High|Critical>` is printed as `VIOLATION line <n>`; exit 1.
Otherwise exit 0.
"""
import argparse
import re
import sys


def violations(report):
    return [(n, "DONE walk reports an unproven requirement with no logged issue id and severity")
            for n, line in enumerate(report.splitlines(), 1)
            if "DONE" in line and "unproven" in line and not re.search(r"\bISS-\w+ (Low|Medium|High|Critical)\b", line)]


def main(argv):
    ap = argparse.ArgumentParser()
    ap.add_argument("--report", required=True)
    a = ap.parse_args(argv)
    found = violations(open(a.report).read())
    for n, why in found:
        print("VIOLATION line %d %s" % (n, why))
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
