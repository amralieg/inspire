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


def status_violations(asks, now):
    out = []
    for a in asks:
        due = parse_time(a["due"])
        reply = a.get("reply")
        if reply is None:
            if now > due:
                out.append("%s: no status by %s" % (a["id"], a["due"]))
        elif not str(reply.get("run_id", "")).strip() or not reply.get("new_due"):
            out.append("%s: status lacks a run id or a hard new due" % a["id"])
    return out


def withdrawal_violations(asks):
    return ["%s: the fix %s makes this ask unnecessary and it is not withdrawn" % (a["id"], a["fixed_by"])
            for a in asks if a.get("fixed_by") and a.get("state") != "WITHDRAWN"]


def walk_due_violations(walks, now):
    out = []
    for w in walks:
        if w.get("state") == "STRUCK" or (w.get("due") and parse_time(w["due"]) < now and w.get("state") != "DONE"):
            if not w.get("new_due") or not (w.get("owner") or w.get("parallel_profile")):
                out.append("%s: struck or overdue walk needs a new due and an owner or a parallel profile" % w["id"])
    return out


def merge_violations(branches):
    return ["%s: CI is clean and the branch is not merged" % b["id"] for b in branches if b.get("ci") == "PASS" and not b.get("merged")]


def rollover_violations(rollovers):
    return ["%s: rollover received from %s with no GO sent and the old coordinator not closed" % (r["id"], r["from"])
            for r in rollovers if not r.get("go_sent") or not r.get("old_closed")]


SEVERITIES = ("Critical", "High", "Medium", "Low", "Very Low")


def recurrence_violations(recurrences):
    return ["%s: defect recurred with no issue row of a named severity" % r["id"]
            for r in recurrences if not r.get("issue") or r.get("severity") not in SEVERITIES]


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("state", help="JSON file: {now, builders: [{id, state, since, acted_at}]}")
    a = ap.parse_args(argv)
    with open(a.state, encoding="utf-8") as f:
        data = json.load(f)
    bad = selfwake_violations(data.get("builders", []), parse_time(data["now"]))
    bad += status_violations(data.get("status_asks", []), parse_time(data["now"]))
    bad += withdrawal_violations(data.get("asks", []))
    bad += walk_due_violations(data.get("walks", []), parse_time(data["now"]))
    bad += merge_violations(data.get("branches", []))
    bad += rollover_violations(data.get("rollovers", []))
    bad += recurrence_violations(data.get("recurrences", []))
    for line in bad:
        print("VIOLATION " + line)
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
