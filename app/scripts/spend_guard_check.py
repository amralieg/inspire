import argparse
import json
import sys
from datetime import datetime


def parse(ts):
    return datetime.fromisoformat(ts.replace("Z", "+00:00"))


def violations(guard, events):
    if float(guard["projected_per_day"]) <= float(guard["cap_per_day"]):
        return []
    start, end = parse(guard["start"]), parse(guard["end"])
    return [e for e in events if e.get("kind") == "builder_create" and start <= parse(e["ts"]) < end]


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--guard", required=True)
    ap.add_argument("--events", required=True)
    args = ap.parse_args(argv)
    with open(args.guard) as g, open(args.events) as v:
        found = violations(json.load(g), json.load(v))
    for e in found:
        print(f"SPEND-GUARD VIOLATION: builder {e.get('id', '?')} created {e['ts']} while projected spend is over the cap")
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main())
