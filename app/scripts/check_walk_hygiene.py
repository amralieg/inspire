#!/usr/bin/env python3
"""Coordinator walk hygiene: flag every walk record that breaks a walk rule.

  check_walk_hygiene.py --data <walk records json>

Exit 0 when nothing is flagged, 1 when any rule flags a record (one line each).
"""
import argparse
import glob
import json
import sys


def blocked_on_unmerged(data):
    dev = set(data.get("dev_shas", []))
    return [f"REQ-1378 walk {w['id']} is BLOCKED on {w['blocked_on']}, which is not on dev"
            for w in data.get("walks", []) if w.get("state") == "BLOCKED" and w.get("blocked_on") and w["blocked_on"] not in dev]


def waiting_without_run(data):
    return [f"REQ-1382 walk {w['id']} is WAITING but names no run it waits on"
            for w in data.get("walks", []) if w.get("state") == "WAITING" and not w.get("run_id")]


def go_without_cron(data):
    return [f"REQ-1384 relay {r['id']} was acknowledged GO but has no cron or watchers"
            for r in data.get("relays", []) if r.get("go_ack") and not (r.get("cron_id") and r.get("watchers"))]


FINISHED = {"PASS", "FAIL", "BLOCKED", "DONE"}


def cleanup_owed(data):
    return [f"REQ-1386 walk {w['id']} finished {w['state']} but its scratch App and run are not cleaned up"
            for w in data.get("walks", []) if w.get("state") in FINISHED and w.get("cleanup") != "done"]


def stuck_runs(data):
    limit = data.get("max_run_hours", 4)
    return [f"REQ-1390 run {r['id']} has been RUNNING {r['hours']}h (limit {limit}h) and is not cancelled"
            for r in data.get("runs", []) if r.get("state") == "RUNNING" and r.get("hours", 0) > limit and not r.get("cancelled")]


VIEWPORTS = ("1440x900", "1280x800")


def viewport_gaps(data):
    found = []
    for w in data.get("walks", []):
        for row, seen in (w.get("rows") or {}).items():
            missing = [v for v in VIEWPORTS if v not in seen]
            if missing:
                found.append(f"REQ-1391 walk {w['id']} row {row} has no result at {', '.join(missing)}")
    return found


def unwalked_rows(data):
    return [f"REQ-1393 walk {w['id']} reports {w['state']} but did not walk {', '.join(sorted(set(w.get('rows_requested', [])) - set(w.get('rows_walked', []))))}"
            for w in data.get("walks", []) if w.get("state") in FINISHED and set(w.get("rows_requested", [])) - set(w.get("rows_walked", []))]


def weakened_check(data):
    return [f"REQ-1398 walk {c['walk']} changed the check {c['before']!r} to {c['after']!r} without an Opus ruling that it is not a weakening"
            for c in data.get("check_changes", []) if c.get("before") != c.get("after") and c.get("opus_ruling") != "not a weakening"]


def build_not_dev(data):
    head = data.get("dev_head", "")
    return [f"REQ-1409 walk {w['id']} installed {w['installed_build']}, not the dev head {head}"
            for w in data.get("walks", []) if w.get("installed_build") and head and not head.startswith(w["installed_build"]) and not w["installed_build"].startswith(head)]


# RULES-END
RULES = [blocked_on_unmerged, waiting_without_run, go_without_cron, cleanup_owed, stuck_runs, viewport_gaps, unwalked_rows, weakened_check, build_not_dev]


def flagged(data):
    return [line for rule in RULES for line in rule(data)]


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--data", action="append", default=[])
    ap.add_argument("--glob")
    args = ap.parse_args(argv)
    paths = args.data + (sorted(glob.glob(args.glob)) if args.glob else [])
    if not paths and not args.glob:
        ap.error("--data or --glob required")
    found = []
    for path in paths:
        with open(path) as f:
            found += flagged(json.load(f))
    for line in found:
        print(line)
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main())
