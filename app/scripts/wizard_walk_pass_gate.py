#!/usr/bin/env python3
"""REQ-1385: a PASS report for a wizard walk names both viewports and the cleanup.

  wizard_walk_pass_gate.py --report REPORT.txt

When the report has wizard and PASS, each of 1440x900, 1280x800 and cleanup it lacks is printed as `VIOLATION <item>`; exit 1.
Otherwise exit 0.
"""
import argparse
import sys

REQUIRED = ("1440x900", "1280x800", "cleanup")


def missing(report):
    text = report.lower()
    if "wizard" not in text or "pass" not in text:
        return []
    return [r for r in REQUIRED if r not in text]


def main(argv):
    ap = argparse.ArgumentParser()
    ap.add_argument("--report", required=True)
    a = ap.parse_args(argv)
    found = missing(open(a.report).read())
    for item in found:
        print("VIOLATION %s is missing from the wizard walk PASS report" % item)
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
