import argparse
import json
import sys

FINISHED = {"DONE", "BLOCKED", "idle"}


def violations(state):
    out = []
    target = int(state.get("target", 14))
    builders = state.get("builders", [])
    for b in builders:
        if b.get("state") in FINISHED and not b.get("archived"):
            out.append(f"finished builder {b['id']} ({b['state']}) not archived")
    for m in state.get("merge_ready", []):
        if m.get("green") and not m.get("merged"):
            out.append(f"green branch {m['id']} not merged")
    briefs = int(state.get("ready_briefs", 0))
    if briefs < target:
        out.append(f"ready briefs {briefs} under target {target}")
    live = sum(1 for b in builders if b.get("state") == "live")
    if live < target and briefs > 0 and not state.get("load_over_limit"):
        out.append(f"live builders {live} under target {target} with {briefs} briefs ready and load within limit")
    active = state.get("active_coordinator")
    for c in state.get("crons", []):
        if active and c.get("owner") != active:
            out.append(f"cron {c.get('id', '?')} still owned by {c.get('owner')}, not {active}")
    handover = state.get("handover") or {}
    if handover.get("received") and not handover.get("go_sent"):
        out.append("handover RECEIVED but GO not sent")
    return out


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--state", required=True)
    with open(ap.parse_args(argv).state) as f:
        found = violations(json.load(f))
    for line in found:
        print(f"HEARTBEAT VIOLATION: {line}")
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main())
