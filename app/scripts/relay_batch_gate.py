#!/usr/bin/env python3
"""REQ-1347: a relay batch that mixes DONE, BLOCKED and WAITING items carries a verdict and a closing action on every item.

  relay_batch_gate.py --report REPORT.txt

An item line is `<session> DONE|BLOCKED|WAITING ...`. When the report holds all three states, an item line without `verdict: <word>` and
`close: <action>` is printed as `VIOLATION <session>`; exit 1. Otherwise exit 0.
"""
import argparse
import re
import sys

ITEM = re.compile(r"^\s*(\w+) (DONE|BLOCKED|WAITING)\b(.*)$")


def violations(report):
    items = [m for m in map(ITEM.match, report.splitlines()) if m]
    if {m.group(2) for m in items} != {"DONE", "BLOCKED", "WAITING"}:
        return []
    return [(m.group(1), "is in a mixed relay batch without a verdict and a closing action") for m in items
            if not (re.search(r"verdict:\s*\w+", m.group(3)) and re.search(r"close:\s*\w+", m.group(3)))]


def main(argv):
    ap = argparse.ArgumentParser()
    ap.add_argument("--report", required=True)
    a = ap.parse_args(argv)
    found = violations(open(a.report).read())
    for i, why in found:
        print("VIOLATION %s %s" % (i, why))
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
