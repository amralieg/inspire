#!/usr/bin/env python3
import json
import re
import sys
from datetime import datetime, timezone

SHA = re.compile(r"\b[0-9a-f]{7,40}\b")


def merge_claims_without_sha(lines):
    return [l for l in lines if re.search(r"\bmerged\b", l, re.I) and not SHA.search(l)]


def stale_beat_minutes(lines, now, max_minutes):
    stamps = [datetime.fromisoformat(m.group(0).replace("Z", "+00:00")) for l in lines for m in [re.match(r"\d{4}-\d\d-\d\d[T ]\d\d:\d\dZ?", l.strip())] if m]
    if not stamps:
        return float("inf")
    late = (now - max(stamps)).total_seconds() / 60
    return late if late > max_minutes else None


def unacted_sweep(items):
    return [i.get("id", "?") for i in items if i.get("paused") or (str(i.get("state", "")).upper() in ("DONE", "BLOCKED", "STALLED") and not i.get("action"))]


def live_shortfall(text, target):
    m = re.search(r"\bLIVE (\d+)/(\d+)\b", text)
    if not m or int(m.group(2)) != target:
        return target
    return max(0, target - int(m.group(1)))


def unruled_check_changes(items):
    return [i.get("check", "?") for i in items if i.get("changed") and not re.search(r"\bD-[A-Za-z0-9-]+\b", str(i.get("ruling", "")))]


def stuck_runs(runs, max_minutes):
    return [r.get("id", "?") for r in runs if str(r.get("state", "")).upper() in ("RUNNING", "PENDING", "QUEUED") and float(r.get("minutes", 0)) > max_minutes and not r.get("cancel_requested")]


def owed_cleanup(walks):
    return [w.get("id", "?") for w in walks if str(w.get("state", "")).upper() in ("DONE", "PASS", "FAIL", "BLOCKED", "ENDED") and w.get("cleanup") == "owed"]


def main(argv):
    if len(argv) == 2 and argv[0] == "sweep":
        bad = unacted_sweep(json.load(open(argv[1])))
        print("\n".join(map(str, bad)))
        return 1 if bad else 0

    if len(argv) == 4 and argv[0] == "beats":
        now = datetime.fromisoformat(argv[2].replace("Z", "+00:00"))
        late = stale_beat_minutes(open(argv[1]).read().splitlines(), now, float(argv[3]))
        if late is not None:
            print(f"beat stale by {late:.0f} min")
        return 0 if late is None else 1

    if len(argv) == 2 and argv[0] == "merges":
        bad = merge_claims_without_sha(open(argv[1]).read().splitlines())
        print("\n".join(bad))
        return 1 if bad else 0
    if len(argv) == 3 and argv[0] == "live":
        short = live_shortfall(open(argv[1]).read(), int(argv[2]))
        if short:
            print(f"live short by {short}")
        return 1 if short else 0

    if len(argv) == 2 and argv[0] == "checks":
        bad = unruled_check_changes(json.load(open(argv[1])))
        print("\n".join(map(str, bad)))
        return 1 if bad else 0

    if len(argv) == 3 and argv[0] == "runs":
        bad = stuck_runs(json.load(open(argv[1])), float(argv[2]))
        print("\n".join(map(str, bad)))
        return 1 if bad else 0

    if len(argv) == 2 and argv[0] == "walks":
        bad = owed_cleanup(json.load(open(argv[1])))
        print("\n".join(map(str, bad)))
        return 1 if bad else 0

    print("usage: coordinator_conduct_check.py merges FILE | beats FILE NOW MAXMIN | sweep FILE | live FILE TARGET")
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
