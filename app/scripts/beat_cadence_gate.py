#!/usr/bin/env python3
"""REQ-0890: consecutive beats are at most --max-gap minutes apart, and the last beat is that recent when --now is given.

  beat_cadence_gate.py --beats BEATS.json [--max-gap 30] [--now 2026-12-14T01:45Z]

BEATS.json is {"beats": ["YYYY-MM-DDTHH:MMZ", ...]}. A beat that follows a gap over the limit, or the last beat when --now is further away than
the limit, is printed as `VIOLATION <beat>`; exit 1. Otherwise exit 0.
"""
import argparse
import json
import sys
from datetime import datetime


def ts(s):
    return datetime.strptime(s, "%Y-%m-%dT%H:%MZ")


def violations(report, max_gap, now=None):
    beats = sorted(report.get("beats", []), key=ts)
    found = [(b, "follows a gap over the limit") for a, b in zip(beats, beats[1:]) if (ts(b) - ts(a)).total_seconds() / 60 > max_gap]
    if now and beats and (ts(now) - ts(beats[-1])).total_seconds() / 60 > max_gap:
        found.append((beats[-1], "is the last beat and is older than the limit"))
    return found


def main(argv):
    ap = argparse.ArgumentParser()
    ap.add_argument("--beats", required=True)
    ap.add_argument("--max-gap", type=int, default=30)
    ap.add_argument("--now")
    a = ap.parse_args(argv)
    found = violations(json.load(open(a.beats)), a.max_gap, a.now)
    for i, why in found:
        print("VIOLATION %s %s" % (i, why))
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
