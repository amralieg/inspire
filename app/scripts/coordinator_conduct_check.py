#!/usr/bin/env python3
import argparse
import json
import sys
from datetime import datetime, timezone

LIVE_ENDED = ("DONE", "BLOCKED", "STALLED")


def parse_time(text):
    return datetime.fromisoformat(text.replace("Z", "+00:00")).astimezone(timezone.utc)


def selfwake_violations(builders, now, grace_s=600):
    out = []
    for b in builders:
        state = str(b.get("state", "")).upper()
        if state == "PAUSED":
            out.append("%s: paused (a sweep never pauses a builder)" % b["id"])
        elif state in LIVE_ENDED and not b.get("acted_at") and (now - parse_time(b["since"])).total_seconds() > grace_s:
            out.append("%s: %s since %s with no action in %ds" % (b["id"], state, b["since"], grace_s))
    return out


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("state", help="JSON file: {now, builders: [{id, state, since, acted_at}]}")
    a = ap.parse_args(argv)
    with open(a.state, encoding="utf-8") as f:
        data = json.load(f)
    bad = selfwake_violations(data.get("builders", []), parse_time(data["now"]))
    for line in bad:
        print("VIOLATION " + line)
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
