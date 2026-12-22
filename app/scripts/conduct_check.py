#!/usr/bin/env python3
import json
import sys
from datetime import datetime


def when(text):
    s = str(text).rstrip("Z")
    for fmt in ("%Y-%m-%dT%H:%M:%S", "%Y-%m-%dT%H:%M"):
        try:
            return datetime.strptime(s, fmt)
        except ValueError:
            pass
    raise ValueError(f"unreadable time {text!r}")


def missed_deadlines(events, dues):
    out = []
    for kind, key, by in dues:
        if not any(e.get("kind") == kind and e.get("id", key) == key and when(e["t"]) <= when(by) for e in events):
            out.append(f"{kind} {key} not done by {by}")
    return out


def violations(events, dues=()):
    return missed_deadlines(events, dues)


def strike_line(events, dues):
    missed = missed_deadlines(events, dues)
    return f"strike: {len(missed)} of {len(dues)} due items missed" if missed else ""


def main(argv):
    events = [json.loads(l) for l in open(argv[1]) if l.strip()]
    dues = [tuple(a[6:].split(",")) for a in argv[2:] if a.startswith("--due=")]
    bad = violations(events, dues)
    print("\n".join(bad + [l for l in [strike_line(events, dues)] if l]))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
