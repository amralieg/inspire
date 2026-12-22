#!/usr/bin/env python3
"""REQ-1319: a relay that says record, close and fix names the fix commit SHA.

  fix_sha_relay_gate.py --report REPORT.txt

A report line that has record, close and fix but no commit SHA (7 to 40 hex chars with a digit) is printed as `VIOLATION line <n>`;
exit 1. Otherwise exit 0.
"""
import argparse
import re
import sys

SHA = re.compile(r"\b(?=[0-9a-f]*\d)[0-9a-f]{7,40}\b")


def missing_sha(report):
    return [n for n, l in enumerate(report.splitlines(), 1)
            if all(w in l.lower() for w in ("record", "close", "fix")) and not SHA.search(l)]


def main(argv):
    ap = argparse.ArgumentParser()
    ap.add_argument("--report", required=True)
    a = ap.parse_args(argv)
    found = missing_sha(open(a.report).read())
    for n in found:
        print("VIOLATION line %d says record, close, fix but names no fix commit SHA" % n)
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
