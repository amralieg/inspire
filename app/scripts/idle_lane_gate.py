#!/usr/bin/env python3
"""REQ-106: no agent sits idle or waiting while rows are open.

  idle_lane_gate.py --lanes LANES.json [--max-idle 300]

LANES.json is a list of {"id", "state", "idle_seconds", "open_rows"}. A lane in state idle or waiting for --max-idle seconds or more
while open_rows is above zero is printed as `VIOLATION <id>`; exit 1. Otherwise exit 0.
"""
import argparse
import json
import sys

WAITING = ("idle", "waiting", "wait")


def idle_lanes(lanes, max_idle):
    return [str(l.get("id")) for l in lanes if str(l.get("state", "")).lower() in WAITING
            and float(l.get("idle_seconds") or 0) >= max_idle and int(l.get("open_rows") or 0) > 0]


def main(argv):
    ap = argparse.ArgumentParser()
    ap.add_argument("--lanes", required=True)
    ap.add_argument("--max-idle", type=int, default=300)
    a = ap.parse_args(argv)
    found = idle_lanes(json.load(open(a.lanes)), a.max_idle)
    for lane in found:
        print("VIOLATION %s is idle with open rows; give it a row or close it" % lane)
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
