#!/usr/bin/env python3
"""REQ-0954: at least the target number of builders are busy and the beat is posted by the deadline.

  builder_busy_gate.py --busy BUSY.json

BUSY.json is {"target", "builders": [{"id", "state"}], "beat_posted_by": "HH:MMZ", "deadline": "HH:MMZ"}. Fewer busy builders than the target, or a
beat posted after the deadline, is printed as `VIOLATION <id>`; exit 1. Otherwise exit 0.
"""
import argparse
import json
import sys


def violations(report):
    found = []
    busy = sum(1 for b in report.get("builders", []) if b.get("state") == "busy")
    if busy < report["target"]:
        found.append(("busy_builders", "%d busy is under the target of %d" % (busy, report["target"])))
    if report["beat_posted_by"] > report["deadline"]:
        found.append(("beat", "was posted after the deadline"))
    return found


def main(argv):
    ap = argparse.ArgumentParser()
    ap.add_argument("--busy", required=True)
    a = ap.parse_args(argv)
    found = violations(json.load(open(a.busy)))
    for i, why in found:
        print("VIOLATION %s %s" % (i, why))
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
