#!/usr/bin/env python3
"""REQ-0880: the M1 compare and the merge verdict are posted by the cutoff and an INTERNAL_ERROR run is rerun.

  cutoff_verdict_gate.py --cutoff CUTOFF.json

CUTOFF.json is {"cutoff": "HH:MMZ", "posted": [{"item", "at"}], "runs": [{"id", "state", "rerun_started"}]}. A missing or late item, or an
INTERNAL_ERROR run with no rerun started, is printed as `VIOLATION <id>`; exit 1. Otherwise exit 0.
"""
import argparse
import json
import sys

ITEMS = ("m1_compare", "merge_verdict")


def violations(report):
    cutoff = report["cutoff"]
    at = {p["item"]: p.get("at") for p in report.get("posted", [])}
    found = [(i, "was not posted by the cutoff") for i in ITEMS if not at.get(i) or at[i] > cutoff]
    found += [(r["id"], "is INTERNAL_ERROR with no rerun started") for r in report.get("runs", []) if r.get("state") == "INTERNAL_ERROR" and not r.get("rerun_started")]
    return found


def main(argv):
    ap = argparse.ArgumentParser()
    ap.add_argument("--cutoff", required=True)
    a = ap.parse_args(argv)
    found = violations(json.load(open(a.cutoff)))
    for i, why in found:
        print("VIOLATION %s %s" % (i, why))
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
