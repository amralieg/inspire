#!/usr/bin/env python3
"""REQ-0873: a walk plan holds at most --max-walks walks and posts the burn and the new CI failures.

  plan_walk_cap_gate.py --plan PLAN.json [--max-walks 6]

PLAN.json is {"walks": [{"id", "workspace"}], "posted": {"burn", "ci_new_failures"}}. More walks than the cap, or a posted figure
that is missing or null, is printed as `VIOLATION <id>`; exit 1. Otherwise exit 0.
"""
import argparse
import json
import sys


def violations(plan, max_walks):
    found = []
    if len(plan.get("walks", [])) > max_walks:
        found.append(("walks", "has more walks than the cap"))
    posted = plan.get("posted") or {}
    found += [(k, "was not posted") for k in ("burn", "ci_new_failures") if posted.get(k) is None]
    return found


def main(argv):
    ap = argparse.ArgumentParser()
    ap.add_argument("--plan", required=True)
    ap.add_argument("--max-walks", type=int, default=6)
    a = ap.parse_args(argv)
    found = violations(json.load(open(a.plan)), a.max_walks)
    for i, why in found:
        print("VIOLATION %s %s" % (i, why))
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
