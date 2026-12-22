#!/usr/bin/env python3
"""REQ-1397: a sweep closes every session idle over the threshold and names the brief id of every dispatch.

  sweep_report_gate.py --sweep SWEEP.json [--max-idle 30]

SWEEP.json is {"sessions": [{"id", "idle_minutes", "closed"}], "dispatched": [{"session", "brief"}]}. A session idle for --max-idle minutes
or more and not closed, or a dispatch with an empty brief, is printed as `VIOLATION <id>`; exit 1. Otherwise exit 0.
"""
import argparse
import json
import sys


def violations(sweep, max_idle):
    idle = [s["id"] for s in sweep.get("sessions", []) if float(s.get("idle_minutes") or 0) >= max_idle and not s.get("closed")]
    unbriefed = [d["session"] for d in sweep.get("dispatched", []) if not str(d.get("brief") or "").strip()]
    return [(i, "is idle over the threshold and not closed") for i in idle] + [(i, "was dispatched without a brief id") for i in unbriefed]


def main(argv):
    ap = argparse.ArgumentParser()
    ap.add_argument("--sweep", required=True)
    ap.add_argument("--max-idle", type=int, default=30)
    a = ap.parse_args(argv)
    found = violations(json.load(open(a.sweep)), a.max_idle)
    for i, why in found:
        print("VIOLATION %s %s" % (i, why))
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
