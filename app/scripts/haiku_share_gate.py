#!/usr/bin/env python3
"""REQ-0886: a beat reports Haiku spend, holds burn at or under --max-burn an hour with --builders or more builders, and every req closed by fixdocs names a sha.

  haiku_share_gate.py --beat BEAT.json [--max-burn 16] [--builders 6]

BEAT.json is {"beat": {"haiku_usd", "total_usd", "burn_per_hour", "builders"}, "closed_by_fixdocs": [{"req", "sha"}]}. No Haiku spend, burn over the
cap with that many builders, or a closed req with an empty sha is printed as `VIOLATION <id>`; exit 1. Otherwise exit 0.
"""
import argparse
import json
import sys


def violations(report, max_burn, builders):
    beat = report.get("beat", {})
    found = []
    if float(beat.get("haiku_usd") or 0) <= 0:
        found.append(("haiku_usd", "shows no Haiku spend"))
    if float(beat.get("burn_per_hour") or 0) > max_burn and int(beat.get("builders") or 0) >= builders:
        found.append(("burn_per_hour", "is over the cap with the builders running"))
    found += [(c["req"], "was closed by fixdocs without a sha") for c in report.get("closed_by_fixdocs", []) if not str(c.get("sha") or "").strip()]
    return found


def main(argv):
    ap = argparse.ArgumentParser()
    ap.add_argument("--beat", required=True)
    ap.add_argument("--max-burn", type=float, default=16)
    ap.add_argument("--builders", type=int, default=6)
    a = ap.parse_args(argv)
    found = violations(json.load(open(a.beat)), a.max_burn, a.builders)
    for i, why in found:
        print("VIOLATION %s %s" % (i, why))
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
