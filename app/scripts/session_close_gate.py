#!/usr/bin/env python3
"""REQ-0876: a session whose close was requested is closed.

  session_close_gate.py --close CLOSE.json

CLOSE.json is {"requests": [{"session", "requested_close", "closed"}]}. A session with a requested close that is not closed is printed
as `VIOLATION <id>`; exit 1. Otherwise exit 0.
"""
import argparse
import json
import sys


def violations(report):
    return [(r["session"], "close was requested and is not closed") for r in report.get("requests", []) if r.get("requested_close") and not r.get("closed")]


def main(argv):
    ap = argparse.ArgumentParser()
    ap.add_argument("--close", required=True)
    a = ap.parse_args(argv)
    found = violations(json.load(open(a.close)))
    for i, why in found:
        print("VIOLATION %s %s" % (i, why))
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
