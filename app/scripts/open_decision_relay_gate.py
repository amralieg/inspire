#!/usr/bin/env python3
"""REQ-0812: a relayed DONE that carries an open decision names its commit SHA and the item the decision is on.

  open_decision_relay_gate.py --report REPORT.txt

A report line with DONE and `open decision` that lacks a commit SHA (7 to 40 hex chars with a digit) or `open decision on <item>` is
printed as `VIOLATION line <n>`; exit 1. Otherwise exit 0.
"""
import argparse
import re
import sys


def violations(report):
    found = []
    for n, line in enumerate(report.splitlines(), 1):
        if "DONE" in line and "open decision" in line:
            sha = any(re.search(r"\d", m) for m in re.findall(r"\b[0-9a-f]{7,40}\b", line))
            if not (sha and re.search(r"open decision on \w+", line)):
                found.append((n, "DONE with an open decision names no commit SHA or decision item"))
    return found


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
