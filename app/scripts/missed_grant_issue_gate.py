#!/usr/bin/env python3
"""REQ-0961: every missed-grant recurrence has an issue row and a severity from the fixed scale.

  missed_grant_issue_gate.py --recurrences RECURRENCES.json

RECURRENCES.json is {"recurrences": [{"id", "issue_row", "severity"}]}. A recurrence with no issue row, or a severity not in Critical, High,
Medium, Low or Very Low, is printed as `VIOLATION <id>`; exit 1. Otherwise exit 0.
"""
import argparse
import json
import sys

SEVERITIES = ("Critical", "High", "Medium", "Low", "Very Low")


def violations(report):
    found = []
    for r in report.get("recurrences", []):
        if not str(r.get("issue_row") or "").strip():
            found.append((r["id"], "has no issue row"))
        if r.get("severity") not in SEVERITIES:
            found.append((r["id"], "has a severity outside the scale"))
    return found


def main(argv):
    ap = argparse.ArgumentParser()
    ap.add_argument("--recurrences", required=True)
    a = ap.parse_args(argv)
    found = violations(json.load(open(a.recurrences)))
    for i, why in found:
        print("VIOLATION %s %s" % (i, why))
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
