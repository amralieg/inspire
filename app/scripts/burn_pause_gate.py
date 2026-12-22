#!/usr/bin/env python3
"""REQ-0888: a beat with burn over --max-burn an hour names the builder it paused.

  burn_pause_gate.py --beats BEATS.json [--max-burn 16]

BEATS.json is {"beats": [{"at", "burn_per_hour", "builders_paused"}]}. A beat over the cap with no builder named as paused is printed as
`VIOLATION <at>`; exit 1. Otherwise exit 0.
"""
import argparse
import json
import sys


def violations(report, max_burn):
    return [(b["at"], "burn is over the cap and no builder is named as paused") for b in report.get("beats", [])
            if float(b.get("burn_per_hour") or 0) > max_burn and not b.get("builders_paused")]


def main(argv):
    ap = argparse.ArgumentParser()
    ap.add_argument("--beats", required=True)
    ap.add_argument("--max-burn", type=float, default=16)
    a = ap.parse_args(argv)
    found = violations(json.load(open(a.beats)), a.max_burn)
    for i, why in found:
        print("VIOLATION %s %s" % (i, why))
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
