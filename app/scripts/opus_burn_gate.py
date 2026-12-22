#!/usr/bin/env python3
"""REQ-0878: Opus spend stays within --cap USD an hour and the M1 and M3 feasibility are posted.

  opus_burn_gate.py --burn BURN.json [--cap 8]

BURN.json is {"hourly": [{"hour", "opus_usd"}], "m1_posted", "m3_feasibility_posted"}. An hour over the cap, or an unposted M1 or M3
feasibility, is printed as `VIOLATION <id>`; exit 1. Otherwise exit 0.
"""
import argparse
import json
import sys


def violations(burn, cap):
    found = [(h["hour"], "Opus spend is over the hourly cap") for h in burn.get("hourly", []) if float(h.get("opus_usd") or 0) > cap]
    found += [(k.replace("_posted", ""), "was not posted") for k in ("m1_posted", "m3_feasibility_posted") if not burn.get(k)]
    return found


def main(argv):
    ap = argparse.ArgumentParser()
    ap.add_argument("--burn", required=True)
    ap.add_argument("--cap", type=float, default=8)
    a = ap.parse_args(argv)
    found = violations(json.load(open(a.burn)), a.cap)
    for i, why in found:
        print("VIOLATION %s %s" % (i, why))
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
