#!/usr/bin/env python3
"""REQ-0889: every failure names a fix commit or a defect id and none is rerun without a fix.

  failure_triage_gate.py --failures FAILURES.json

FAILURES.json is {"failures": [{"id", "fix_commit", "defect_id", "rerun_without_fix"}]}. A failure with neither a fix commit nor a defect id,
or one rerun without a fix, is printed as `VIOLATION <id>`; exit 1. Otherwise exit 0.
"""
import argparse
import json
import sys


def violations(report):
    found = []
    for f in report.get("failures", []):
        if not str(f.get("fix_commit") or "").strip() and not str(f.get("defect_id") or "").strip():
            found.append((f["id"], "has neither a fix commit nor a defect id"))
        if f.get("rerun_without_fix"):
            found.append((f["id"], "was rerun without a fix"))
    return found


def main(argv):
    ap = argparse.ArgumentParser()
    ap.add_argument("--failures", required=True)
    a = ap.parse_args(argv)
    found = violations(json.load(open(a.failures)))
    for i, why in found:
        print("VIOLATION %s %s" % (i, why))
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
