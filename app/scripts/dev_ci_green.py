#!/usr/bin/env python3
import argparse
import json
import sys

GOOD = {"success"}


def has_green(runs):
    return any((r or {}).get("conclusion") in GOOD for r in runs)


def problems(runs, window=200):
    recent = [r for r in runs if r.get("status", "completed") == "completed"][:window]
    if not recent:
        return ["no completed dev CI run in the list"]
    good = [r for r in recent if r.get("conclusion") in GOOD]
    if not good:
        return ["0 of the last %d dev CI runs succeeded" % len(recent)]
    if recent[0].get("conclusion") not in GOOD:
        return ["the latest dev CI run %s is %s" % (recent[0].get("headSha", "?")[:9], recent[0].get("conclusion"))]
    return []


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("runs_json", help="gh run list --branch dev --json status,conclusion,headSha output")
    ap.add_argument("--window", type=int, default=200)
    a = ap.parse_args(argv)
    found = problems(json.load(open(a.runs_json)), a.window)
    for line in found:
        print("RED: " + line)
    if not found:
        print("GREEN")
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main())
