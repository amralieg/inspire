#!/usr/bin/env python3
import argparse
import json
import sys
from datetime import datetime


def when(text):
    return datetime.fromisoformat(str(text).replace("Z", "+00:00"))


def late_rows(beat):
    now = when(beat["now"])
    return [f"REQ-0927 {m['id']} was due {m['due']} and is neither done nor blocked"
            for m in beat.get("milestones", []) if not m.get("done") and not m.get("blocker") and when(m["due"]) < now]


def too_few_builders(beat):
    live = sum(1 for b in beat.get("builders", []) if b.get("state") == "live")
    want, open_rows = int(beat.get("builders_wanted", 6)), int(beat.get("open_rows", 0))
    return [f"REQ-0932 {live} builders live, {want} wanted, {open_rows} rows open"] if live < want and open_rows > live else []


def beat_lacks_dates(beat):
    if "beat_text" not in beat:
        return []
    text = str(beat.get("beat_text", ""))
    return [f"REQ-0933 the beat does not post the date of {m['id']} ({m['due']})" for m in beat.get("milestones", []) if m["due"] not in text]


def green_not_merged(beat):
    return [f"REQ-0935 lane {l['name']} is green and not merged" for l in beat.get("lanes", []) if l.get("ci") == "green" and not l.get("merged")]


def lane_past_deadline(beat):
    now = when(beat["now"])
    return [f"REQ-0936 lane {l['name']} is past {l['due']}, not merged, no blocker named"
            for l in beat.get("lanes", []) if l.get("due") and when(l["due"]) <= now and not l.get("merged") and not str(l.get("blocker", "")).strip()]


def queued_while_idle(beat):
    idle = int(beat.get("idle_hosts", 0))
    return [f"REQ-0940 {r['name']} is queued while {idle} host(s) are idle; start it now" for r in beat.get("reruns", []) if r.get("state") == "queued" and idle > 0]


def unacted_done(beat):
    return [f"REQ-1022 builder {b.get('name', '?')} is DONE and the sweep did not act on it" for b in beat.get("builders", []) if b.get("state") == "done" and b.get("acted") is False]


def unacted_blocked(beat):
    return [f"REQ-1023 builder {b.get('name', '?')} is BLOCKED and the sweep did not act on it" for b in beat.get("builders", []) if b.get("state") == "blocked" and b.get("acted") is False]


def unacted_stalled(beat):
    return [f"REQ-1024 builder {b.get('name', '?')} is stalled and the sweep did not act on it" for b in beat.get("builders", []) if b.get("state") == "stalled" and b.get("acted") is False]


def paused_loop(beat):
    return [f"REQ-1025 the selfwake loop is {beat['selfwake']}; it must never pause"] if beat.get("selfwake") in ("paused", "stopped") else []


def sweep_overdue(beat):
    if "last_sweep" not in beat:
        return []
    gap = (when(beat["now"]) - when(beat["last_sweep"])).total_seconds()
    return [f"REQ-1029 the last scout sweep was {int(gap // 60)} min ago, over the {int(beat.get('sweep_every_min', 10))} min cadence"] if gap > 60 * int(beat.get("sweep_every_min", 10)) else []


def sweep_not_scout(beat):
    return [f"REQ-1030 the sweep ran on {beat['sweep_model']}, not the Haiku scout"] if beat.get("sweep_model") and "haiku" not in str(beat["sweep_model"]).lower() else []


def sweep_split(beat):
    n = int(beat.get("sweeps_this_tick", 1))
    return [f"REQ-1031 {n} sweeps ran in one tick; it must be one scout call"] if n > 1 else []


def report_missing(beat):
    now, out = when(beat["now"]), []
    for r in beat.get("reports", []):
        if "due" not in r or when(r["due"]) > now or r.get("state") == "done":
            continue
        if r.get("state") != "blocked":
            out.append(f"REQ-1026 {r['name']} reported neither DONE nor BLOCKED by {r['due']}")
        elif not (r.get("cause") and r.get("new_due")):
            out.append(f"REQ-1026 {r['name']} is BLOCKED without a cause and one new due time")
    return out


def idle_slots_unfilled(beat):
    if int(beat.get("open_rows", 0)) <= 0:
        return []
    return [f"REQ-1027 host {h['name']} has {h['idle_slots']} idle builder slots while rows are open" for h in beat.get("hosts", []) if int(h.get("idle_slots", 0)) > 0]


def eta_cause_missing(beat):
    text = beat.get("beat_text")
    return [f"REQ-1028 the ETA moved {m['from']} to {m['to']} and the beat gives no cause" for m in beat.get("eta_moves", [])
            if not m.get("cause") or (text is not None and m["cause"] not in text)]


def first_beat_missing(beat):
    due, first = beat.get("first_beat_due"), beat.get("first_beat_at")
    if not due or (not first and when(due) > when(beat["now"])) or (first and when(first) <= when(due)):
        return []
    return [f"REQ-1032 the first beat was due {due} and {'came at ' + first if first else 'is missing'}"]


def report_extended(beat):
    return [f"REQ-1033 {r['name']} moved to {r['due']} past its final {r['final_due']}; no further extension" for r in beat.get("reports", [])
            if r.get("final_due") and "due" in r and when(r["due"]) > when(r["final_due"])]


def rerun_waiting_after_gate(beat):
    return [f"REQ-1435 rerun {r['name']} still waits though its gating runs ended" for r in beat.get("reruns", []) if r.get("state") == "waiting" and r.get("gate_runs_live", 1) == 0]


def stray_run(beat):
    return [f"REQ-1436 run {r['id']} is running with no owner" for r in beat.get("runs", []) if r.get("state") == "running" and not r.get("owner")]


def real_failure_unfixed(beat):
    return [f"REQ-1438 commit {f['sha']} has a REAL CI failure and no fix dispatched" for f in beat.get("ci_triage", []) if f.get("class") == "real" and not f.get("fix")]


def cleanup_pending_after_runs(beat):
    return [f"REQ-1439 cleanup {c['name']} is pending with no run live" for c in beat.get("cleanups", []) if c.get("state") == "pending" and int(beat.get("live_runs", 1)) == 0]


def done_branch_unmerged(beat):
    return [f"REQ-1443 branch {b['name']} is DONE but not through CI, review and merge" for b in beat.get("branches", []) if b.get("state") == "done" and not (b.get("ci") and b.get("reviewed") and b.get("merged"))]


def coordinator_silent(beat):
    now, limit = when(beat["now"]), 60 * int(beat.get("coordinator_silence_min", 30))
    return [f"REQ-1444 coordinator {c['name']} shows running with no activity since {c['last_activity']}" for c in beat.get("coordinators", [])
            if c.get("state") == "running" and (now - when(c["last_activity"])).total_seconds() > limit]


def ci_jobs_below_floor(beat):
    floor = int(beat.get("ci_floor", 4))
    return [f"REQ-1456 profile {p['name']} has {p['active_ci']} active CI jobs, {floor} wanted" for p in beat.get("profiles", []) if int(p.get("active_ci", 0)) < floor]


def builders_below_open_work(beat):
    if "open_feature_rows" not in beat and "open_high_issues" not in beat:
        return []
    need = min(28, int(beat.get("open_feature_rows", 0)) + int(beat.get("open_high_issues", 0)))
    live = sum(1 for b in beat.get("builders", []) if b.get("state") == "live")
    return [f"REQ-1459 {live} builders live for {need} open feature rows and High issues"] if live < need else []


def partial_relay_open(beat):
    return [f"REQ-1334 relay {r['name']} is partial and the remainder is not queued" for r in beat.get("relays", []) if r.get("partial") and not r.get("remainder_queued")]


def ttfuc_not_faster(beat):
    t = beat.get("ttfuc")
    return [f"REQ-0821 TTFUC median {t['median']} s is not below the prior {t['prior_median']} s"] if t and t["median"] >= t["prior_median"] else []


def rerun_blocked_app_free(beat):
    return [f"REQ-0841 rerun {r['name']} failed with a 403 and the App is free; re-dispatch it" for r in beat.get("reruns", []) if isinstance(r, dict) and r.get("state") == "failed_403" and beat.get("app_free")]


def blocked_walk_not_redispatched(beat):
    return [f"REQ-1111 walk {w['name']} is BLOCKED and not re-dispatched on the serverless runner" for w in beat.get("walks", []) if w.get("state") == "blocked" and not w.get("redispatched")]


def blocked_walk_undiagnosed(beat):
    return [f"REQ-1121 walk {w['name']} is BLOCKED with no diagnosis dispatched" for w in beat.get("walks", []) if w.get("state") in ("blocked", "failed") and not w.get("diagnosing")]


def fixture_revoked_after_start(beat):
    return [f"REQ-1123 walk {w['name']} revoked its fixture after the start" for w in beat.get("walks", [])
            if w.get("fixture_revoked_at") and w.get("started_at") and when(w["fixture_revoked_at"]) > when(w["started_at"])]


def decision_unrecorded(beat):
    return [f"REQ-1146 builder {b.get('name', '?')} awaits a decision and none is recorded" for b in beat.get("builders", []) if b.get("decision_needed") and not b.get("decision_id")]


RULES = [late_rows, too_few_builders, beat_lacks_dates, green_not_merged, lane_past_deadline, queued_while_idle, unacted_done, unacted_blocked, unacted_stalled, paused_loop, sweep_overdue, sweep_not_scout, sweep_split, report_missing, idle_slots_unfilled, eta_cause_missing, first_beat_missing, report_extended, rerun_waiting_after_gate, stray_run, real_failure_unfixed, cleanup_pending_after_runs, done_branch_unmerged, coordinator_silent, ci_jobs_below_floor, builders_below_open_work, partial_relay_open, ttfuc_not_faster, rerun_blocked_app_free, blocked_walk_not_redispatched, blocked_walk_undiagnosed, fixture_revoked_after_start, decision_unrecorded]


def check(beat):
    return [line for rule in RULES for line in rule(beat)]


def main(argv=None):
    parser = argparse.ArgumentParser()
    parser.add_argument("beat")
    args = parser.parse_args(argv)
    with open(args.beat, encoding="utf-8") as fh:
        problems = check(json.load(fh))
    for line in problems:
        print(line)
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
