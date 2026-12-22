#!/usr/bin/env python3
"""REQ-0809: a relayed BLOCKER names the builders it replaced and the workspace the work moved to.

  blocker_relay_gate.py --report REPORT.txt

A report line with BLOCKER that lacks `replaced: <builder ids>` or `workspace: <name>` is printed as `VIOLATION line <n>`; exit 1.
Otherwise exit 0.
"""
import argparse
import re
import sys


def violations(report):
    found = []
    for n, line in enumerate(report.splitlines(), 1):
        if "BLOCKER" in line and not (re.search(r"replaced:\s*\w+", line) and re.search(r"workspace:\s*\w+", line)):
            found.append((n, "BLOCKER names no replaced builders or new workspace"))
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
