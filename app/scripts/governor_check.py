import argparse
import json
import sys
from datetime import datetime, timedelta, timezone


def ts(value):
    return datetime.fromisoformat(value.replace("Z", "+00:00")).astimezone(timezone.utc)


def violations(state):
    out = []
    now = ts(state["now"])
    features = state.get("features", [])
    for d in state.get("feature_deadlines", []):
        done = [f for f in features if f.get("state") == "DONE" and f.get("dev_sha") and f.get("done_at") and ts(f["done_at"]) <= ts(d["due"])]
        if now > ts(d["due"]) and len(done) < int(d.get("need", 1)):
            out.append(f"{d['row']}: {len(done)} of {d.get('need', 1)} features DONE with a dev SHA by {d['due']}")
    beat = state.get("beat") or {}
    if beat:
        if now - ts(beat["last_at"]) > timedelta(seconds=int(beat.get("max_age_s", 1800))):
            out.append("beat stale: no beat appended within the allowed age")
        elif not beat.get("names_builders"):
            out.append("latest beat does not name the builders")
    builders = state.get("builders", [])
    want = int(state.get("builder_target", 12))
    live = [b for b in builders if b.get("state") == "live"]
    if state.get("capacity_available", True) and len(live) < want:
        out.append(f"{len(live)} live builders under target {want}")
    for b in live:
        if b.get("model") != "sonnet":
            out.append(f"builder {b['id']} is {b.get('model')}, not sonnet")
        if not b.get("row"):
            out.append(f"builder {b['id']} has no feature row or Critical/High issue")
        silent = b.get("last_output_at") and now - ts(b["last_output_at"]) > timedelta(seconds=int(state.get("silent_after_s", 1200)))
        if silent and not (b.get("terminated") and b.get("relaunched")):
            out.append(f"builder {b['id']} silent and not terminated and relaunched")
    for b in builders:
        if b.get("state") == "idle" and not b.get("closed"):
            out.append(f"idle builder {b['id']} not closed")
    for w in state.get("walkers", []):
        if w.get("stalled") and not (w.get("terminated") and w.get("relaunched")):
            out.append(f"stalled walker {w['id']} not terminated and relaunched")
    for r in state.get("ci_runs", []):
        if r.get("status") == "INTERNAL_ERROR" and not r.get("resubmitted"):
            out.append(f"CI run {r['id']} INTERNAL_ERROR not resubmitted")
    final = state.get("final_deadline")
    if final and now > ts(final):
        open_features = [f["id"] for f in features if f.get("state") != "DONE"]
        if open_features:
            out.append(f"{len(open_features)} features not DONE after {final}")
    for a in state.get("scheduled", []):
        if now > ts(a["due"]) and not a.get("done"):
            out.append(f"{a['row']}: scheduled action overdue ({a.get('action', '?')}, due {a['due']})")
    releases = state.get("releases", [])
    if len(releases) < int(state.get("releases_wanted", 0)):
        out.append(f"{len(releases)} releases ready, {state['releases_wanted']} wanted")
    for r in releases:
        if not r.get("e2e_passed"):
            out.append(f"release {r['name']} has no passing E2E run")
        if not r.get("opened_in_browser"):
            out.append(f"release {r['name']} not opened in a browser after the build")
    return out


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--state", required=True)
    with open(ap.parse_args(argv).state) as f:
        found = violations(json.load(f))
    for line in found:
        print(f"GOVERNOR VIOLATION: {line}")
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main())
