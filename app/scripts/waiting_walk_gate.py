#!/usr/bin/env python3
"""REQ-1392: a WAITING walk is never reported PASS, and a superseded row names its duplicate id.

  waiting_walk_gate.py --report REPORT.txt

A line with WAITING and a PASS that is not `nothing PASS`, or with SUPERSEDED and no `duplicate of REQ-n`, is printed as
`VIOLATION line <n>`; exit 1. Otherwise exit 0.
"""
import argparse
import re
import sys


def bad_lines(report):
    out = []
    for n, l in enumerate(report.splitlines(), 1):
        waiting_pass = "WAITING" in l and "PASS" in re.sub(r"nothing PASS", "", l)
        no_duplicate = "SUPERSEDED" in l.upper() and not re.search(r"duplicate of REQ-\d+", l)
        if waiting_pass or no_duplicate:
            out.append(n)
    return out


def main(argv):
    ap = argparse.ArgumentParser()
    ap.add_argument("--report", required=True)
    a = ap.parse_args(argv)
    found = bad_lines(open(a.report).read())
    for n in found:
        print("VIOLATION line %d reports a WAITING walk as PASS or a superseded row without its duplicate id" % n)
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
