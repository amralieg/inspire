import datetime
import sys

FORMAT = "%Y-%m-%dT%H:%MZ"
OPEN_STATES = ("OPEN", "BUILDING", "LOCAL", "DEV", "BLOCKED")


def _t(text):
    return datetime.datetime.strptime(text, FORMAT)


def feature_done_by(rows, deadline, now):
    if _t(now) < _t(deadline):
        return []
    done = [r for r in rows if r.get("kind") == "feature" and r.get("state") == "DONE" and r.get("done_at", "9") <= deadline]
    return [] if done else [f"no feature DONE by {deadline}"]


def builder_lane_violations(builders, rows, want=12):
    by_id = {r["id"]: r for r in rows}
    out = [f"only {len(builders)} builders, need {want}"] if len(builders) < want else []
    for b in builders:
        row = by_id.get(b.get("row"))
        if row is None:
            out.append(f"{b['id']}: no ledger row")
        elif row.get("kind") != "feature" and row.get("severity") not in ("Critical", "High"):
            out.append(f"{b['id']}: row {row['id']} is neither a feature nor Critical or High")
    return out


def finish_by_violations(rows, deadline, now):
    out = []
    for r in rows:
        if r.get("state") not in OPEN_STATES:
            continue
        eta = r.get("eta")
        if eta is None:
            out.append(f"{r['id']}: open with no ETA")
        elif eta > deadline:
            out.append(f"{r['id']}: ETA {eta} is after {deadline}")
        elif now > deadline:
            out.append(f"{r['id']}: still open past {deadline}")
    return out


def beat_violations(beats, closes, now, stale_min=30, beat_by=None, close_by=None, need=2):
    out = []
    last = max((b["at"] for b in beats), default=None)
    if last is None or (_t(now) - _t(last)).total_seconds() > stale_min * 60:
        out.append(f"beat stale over {stale_min} min")
    if beat_by and _t(now) >= _t(beat_by) and not any(b["at"] <= beat_by and b["at"] >= beat_by[:11] + "00:00Z" and b.get("builders") for b in beats):
        out.append(f"no beat naming builders by {beat_by}")
    if close_by and _t(now) >= _t(close_by):
        got = [c for c in closes if c.get("kind") == "feature" and c.get("sha") and c.get("at", "9") <= close_by]
        if len(got) < need:
            out.append(f"{len(got)} of {need} features closed with a SHA by {close_by}")
    return out


def stall_violations(sessions, slots, now, features_on_dev, merge_by=None, silent_min=10):
    out = [f"{s['id']}: silent over {silent_min} min, terminate and relaunch" for s in sessions
           if (_t(now) - _t(s["last_output"])).total_seconds() > silent_min * 60]
    idle = slots - len(sessions)
    if idle > 0:
        out.append(f"{idle} idle slots, refill")
    if merge_by and _t(now) >= _t(merge_by) and not features_on_dev:
        out.append(f"no verified feature on dev by {merge_by}")
    return out


def lookup_violations(batches):
    return [f"{b['id']}: {b['size']} lookups not sent as one scout call on haiku" for b in batches
            if b["size"] >= 3 and not (b.get("via") == "scout" and b.get("model") == "haiku" and b.get("calls") == 1)]


def opus_misuse(sessions):
    return [f"{s['id']}: on opus for {s.get('task')!r}, only gate-failed-twice is allowed" for s in sessions
            if s.get("model") == "opus" and not str(s.get("task", "")).startswith("OPUS: gate-failed-twice")]


REQUIRED_POSTS = {}
REQUIRED_POSTS["REQ-0869"] = ("new_failure_count",)


def missing_posts(row, posts, now, by):
    if _t(now) < _t(by):
        return []
    posted = {p["kind"] for p in posts if p["at"] <= by}
    return [f"{kind} not posted by {by}" for kind in REQUIRED_POSTS[row] if kind not in posted]


def walk_result_violations(runs):
    out = []
    for r in runs:
        if r.get("state") == "ended" and not r.get("result_read"):
            out.append(f"{r['id']}: ended and its result was not read")
        if r.get("restarts", 0):
            out.append(f"{r['id']}: builder restarted {r['restarts']} times")
    return out


REQUIRED_POSTS["REQ-0873"] = ("walk_plan", "burn", "new_failure_count")


def plan_violations(plan, workspaces, cap=6):
    out = [f"{len(plan)} walks, cap is {cap}"] if len(plan) > cap else []
    counts = [sum(1 for w in plan if w.get("workspace") == ws) for ws in workspaces]
    if counts and max(counts) - min(counts) > 1:
        out.append("walks not spread over the workspaces: " + "/".join(map(str, counts)))
    return out


def close_violations(sessions, due):
    live = {s["id"] for s in sessions if s.get("live")}
    return [f"{sid}: due to close and still live" for sid in due if sid in live]


REQUIRED_POSTS["REQ-0878"] = ("opus_spend", "m1", "m3_feasibility")


def m3_feasible(open_rows, builders, rows_per_builder_hour, now, deadline):
    if builders < 1 or rows_per_builder_hour <= 0:
        return False
    hours = (_t(deadline) - _t(now)).total_seconds() / 3600
    return open_rows <= builders * rows_per_builder_hour * hours


REQUIRED_POSTS["REQ-0880"] = ("m1_compare", "cls5k2_verdict")


def rerun_violations(runs, workspace):
    reran = {r["of"] for r in runs if r.get("of") and r.get("workspace") == workspace}
    return [f"{r['id']}: INTERNAL_ERROR with no rerun on {workspace}" for r in runs if r.get("error") == "INTERNAL_ERROR" and r["id"] not in reran]


def beat_cost_violations(beat, cap=16.0, builders=6):
    out = []
    if not beat.get("haiku_share", 0) > 0:
        out.append("haiku share is not above 0")
    if beat.get("builders") == builders and not beat.get("burn", cap + 1) <= cap:
        out.append(f"burn {beat.get('burn')} is over ${cap}/h with {builders} builders")
    out += [f"{c['id']}: closed with no SHA on dev" for c in beat.get("closed", []) if not c.get("sha")]
    return out


def burn_pause_violations(beat, cap=16.0):
    if beat.get("burn") is None:
        return ["beat shows no burn"]
    if beat["burn"] <= cap:
        return []
    paused = beat.get("paused")
    return [] if paused in beat.get("builder_ids", []) else [f"burn {beat['burn']} over ${cap}/h and no builder named as paused"]


def triage_violations(failures, triage):
    by_run = {t["run"]: t for t in triage}
    out = []
    for f in failures:
        t = by_run.get(f)
        if t is None or not (t.get("fix") or t.get("defect")):
            out.append(f"{f}: no fix or filed defect")
        elif t.get("rerun") and not t.get("fix"):
            out.append(f"{f}: rerun without a fix")
        if t is not None and t.get("model") != "haiku":
            out.append(f"{f}: triage not done by a haiku scout")
    return out


def beat_gap_violations(beat_times, now, gap_min=30):
    marks = sorted(beat_times) + [now]
    return [f"no beat for {int((_t(b) - _t(a)).total_seconds() // 60)} min after {a}" for a, b in zip(marks, marks[1:])
            if (_t(b) - _t(a)).total_seconds() > gap_min * 60]


def done_report_violations(reports, remote_shas):
    out = []
    for r in reports:
        if r.get("state") != "DONE":
            continue
        sha = r.get("sha")
        if not sha:
            out.append(f"{r['id']}: DONE with no SHA")
        elif not any(s.startswith(sha) or sha.startswith(s) for s in remote_shas):
            out.append(f"{r['id']}: DONE SHA {sha} not on the remote")
    return out


def open_list_violations(rows, slots):
    out = []
    for r in rows:
        if not r.get("owner"):
            out.append(f"{r['id']}: no owner in the open list")
        if r.get("state") in OPEN_STATES and r.get("green_on_dev"):
            out.append(f"{r['id']}: green on dev but not closed")
    for name, s in sorted(slots.items()):
        if s["running"] < s.get("min", 1):
            out.append(f"{name}: {s['running']} running, below {s.get('min', 1)}")
    return out


def deadline_violations(commitments, now):
    out = []
    for c in commitments:
        if _t(now) <= _t(c["due"]):
            continue
        if not (c.get("closed") or c.get("run_id") or c.get("walk_closed")):
            out.append(f"{c['id']}: due {c['due']}, no live run id and not closed")
    return out


def result_routing_violations(results):
    out = []
    for r in results:
        if r.get("verdict") == "pass":
            if not r.get("closed"):
                out.append(f"{r['id']}: pass not closed")
        elif not (r.get("sent_back_to") or r.get("closed")):
            out.append(f"{r['id']}: {r.get('verdict')} not sent back to a builder")
    return out


def failing_walk_violations(results):
    out = []
    for r in results:
        if r.get("verdict") == "pass":
            continue
        fix = r.get("fix")
        if not fix:
            out.append(f"{r['id']}: {r.get('verdict')} with no fix builder dispatched")
        elif fix.get("model") == "opus" and not str(fix.get("tag", "")).startswith("OPUS:"):
            out.append(f"{r['id']}: Opus fix builder without an OPUS tag")
    return out


def waiting_builder_violations(builders):
    out = []
    for b in builders:
        if b.get("state") != "waiting":
            continue
        if not b.get("waits_on"):
            out.append(f"{b['id']}: waiting on no run id")
        if not b.get("follow_up"):
            out.append(f"{b['id']}: waiting with no follow-up when the run ends")
    return out


def freeze_violations(freeze_from, unfreeze, created, beats):
    start = _t(freeze_from)
    end = _t(unfreeze) if unfreeze else None
    inside = lambda at: _t(at) >= start and (end is None or _t(at) < end)
    out = [f"{c['id']}: created {c['at']} during the budget freeze" for c in created if inside(c["at"])]
    for b in beats:
        if inside(b["at"]) and not (b.get("freeze") is True and b.get("family_rate") is not None):
            out.append(f"beat {b['at']}: freeze or family $/h missing")
    return out


def stalled_dev_violations(dev_commit_times, deadline, now, dispatch_list):
    if _t(now) < _t(deadline) or any(_t(c) <= _t(deadline) for c in dev_commit_times):
        return []
    if not dispatch_list:
        return [f"dev has no new commit by {deadline} and no dispatch list was sent"]
    return [f"dispatch {d.get('id')}: no deadline" for d in dispatch_list if not d.get("deadline")]


def idle_session_violations(sessions, now, limit_min=30):
    out = []
    for s in sessions:
        if (_t(now) - _t(s["last_active"])).total_seconds() < limit_min * 60 or s.get("closed") and s.get("result_read") and (s.get("redispatched") or s.get("slot_reused")):
            continue
        out.append(f"{s['id']}: idle {int((_t(now) - _t(s['last_active'])).total_seconds() // 60)} min, result read, closed and work re-dispatched or slot reused not all done")
    return out


def free_slot_violations(slots, highs):
    free = sum(max(s["cap"] - s["running"], 0) for s in slots.values())
    waiting = [h["id"] for h in highs if not h.get("assigned")]
    return [f"{free} slot(s) free and High {h} has no builder" for h in waiting[:free]]


def independent_work_violations(rows, open_question, builders):
    busy = {b.get("row") for b in builders if b.get("state") == "running"}
    return [f"{r['id']}: does not depend on {open_question} and has no running builder" for r in rows
            if r.get("state") in OPEN_STATES and open_question not in r.get("depends_on", []) and r["id"] not in busy]


def sweep_scout_violations(sweeps):
    out = []
    for s in sweeps:
        if s.get("model") != "haiku" or s.get("calls") != 1:
            out.append(f"{s['at']}: live-builder sweep not one haiku scout call")
    return out


def sweep_action_violations(found, actions):
    acted = {a["session"] for a in actions}
    return [f"{s['id']}: {s['state']} found by the sweep with no action" for s in found
            if s["state"] in ("DONE", "BLOCKED", "stalled") and s["id"] not in acted]


def sweep_chain_violations(sweeps):
    marks = sorted(sweeps, key=lambda s: s["at"])
    return [f"{s['at']}: sweep ends with no next wake scheduled (a pause)" for i, s in enumerate(marks)
            if i < len(marks) - 1 and not s.get("next_wake")] + (
        [f"{marks[-1]['at']}: last sweep has no next wake scheduled"] if marks and not marks[-1].get("next_wake") else [])


def sweep_coverage_violations(live_builders, swept):
    seen = set(swept)
    return [f"{b}: live builder missing from the sweep" for b in live_builders if b not in seen]


def merge_report_violations(merges, now):
    out = []
    for m in merges:
        if _t(now) < _t(m["due"]):
            continue
        if not m.get("merged_at") or _t(m["merged_at"]) > _t(m["due"]):
            out.append(f"{m['id']}: not merged by {m['due']}")
        elif not m.get("compare_clean"):
            out.append(f"{m['id']}: merged with a compare that is not clean")
        elif not m.get("quoted_sha") or not str(m.get("remote_sha", "")).startswith(m["quoted_sha"]):
            out.append(f"{m['id']}: quoted SHA is not the ls-remote SHA")
    return out


def beat_add_violations(beats, added, rows, due):
    out = []
    if not any(_t(b) <= _t(due) for b in beats):
        out.append(f"no beat by {due}")
    if len(added) > 1:
        out.append(f"{len(added)} builders added, at most one")
    kinds = {r["id"]: r.get("kind") for r in rows}
    out += [f"{a['id']}: added builder {a['model']} on {a['row']} is not a Sonnet builder on a feature row" for a in added
            if a.get("model") != "sonnet" or kinds.get(a["row"]) != "feature"]
    return out


def verified_on_dev_violations(features, slots, cap, deadline, now):
    if _t(now) < _t(deadline):
        return []
    out = [f"{f['id']}: verified but not on dev by {deadline}" for f in features if f.get("verified") and not f.get("on_dev")]
    out += [f"{f['id']}: DONE and not closed" for f in features if f.get("state") == "DONE" and not f.get("closed")]
    if slots < cap:
        out.append(f"{slots} of {cap} slots filled")
    return out


def gate_wait_violations(builders, now, refill_min=5):
    out = []
    for b in builders:
        if not (b.get("pushed") and b.get("waiting_on_gate")):
            continue
        if not (b.get("ack_sha") and b.get("gate_run")):
            out.append(f"{b['id']}: waiting on a gate without a DONE ack carrying the SHA and gate run id")
        elif not b.get("closed"):
            out.append(f"{b['id']}: acked but still holding its slot while the gate runs")
        elif not b.get("refilled_at") and (_t(now) - _t(b["closed_at"])).total_seconds() > refill_min * 60:
            out.append(f"{b['id']}: slot not refilled within {refill_min} min")
    return out


def handshake_violations(events):
    out = []
    kinds = [e["kind"] for e in events]
    if "received" not in kinds:
        return ["no RECEIVED reply to the handshake"]
    if "go" not in kinds:
        out.append("no GO received")
    first_go = kinds.index("go") if "go" in kinds else len(kinds)
    out += [f"{e['kind']} at {e['at']}: done before GO" for e in events[:first_go] if e["kind"] in ("cron", "archive", "refill", "watcher")]
    if kinds.index("received") > first_go:
        out.append("GO arrived before RECEIVED was sent")
    return out


def go_refill_violations(refills, first_row, run_ids, watcher_runs):
    out = []
    if not refills or refills[0] != first_row:
        out.append(f"first refill is {refills[0] if refills else 'none'}, not {first_row}")
    missing = [r for r in run_ids if r not in set(watcher_runs)]
    out += [f"run {r}: not in the relaunched watcher" for r in missing]
    return out


def eta_violations(eta_sent_at, due, eta):
    if not eta_sent_at or _t(eta_sent_at) > _t(due):
        return [f"no committed RC ETA sent by {due}"]
    if eta.get("at"):
        return []
    return [] if eta.get("unknown") and eta.get("missing_input") else ["ETA is neither a time nor unknown with its missing input"]


def stallcheck_violations(builders, now, silent_min=15):
    out = []
    for b in builders:
        idle = int((_t(now) - _t(b["last_edit"])).total_seconds() // 60)
        if idle > silent_min and not b.get("handed_over"):
            out.append(f"{b['id']}: no edits for {idle} min and its run not handed over")
    return out


def refill_state_violations(live, want, files_read, required=("ci", "mvp")):
    out = [f"{live} live, want {want}"] if live < want else []
    out += [f"{name} state file not checked" for name in required if name not in set(files_read)]
    return out


def go_after_received_violations(handovers):
    out = []
    for h in handovers:
        if not h.get("received_at"):
            out.append(f"{h['id']}: GO sent with no RECEIVED" if h.get("go_at") else f"{h['id']}: no RECEIVED")
        elif not h.get("go_at"):
            out.append(f"{h['id']}: RECEIVED but no GO sent")
        elif _t(h["go_at"]) < _t(h["received_at"]):
            out.append(f"{h['id']}: GO sent before RECEIVED")
    return out


def handover_complete_violations(handover):
    out = []
    if not handover.get("go_at"):
        return ["no GO to acknowledge"]
    if not handover.get("ack_at") or _t(handover["ack_at"]) < _t(handover["go_at"]):
        out.append("no GO ACK after the GO")
    out += [f"handover step not done: {s}" for s in ("state_file_moved", "predecessor_closed", "crons_recreated") if not handover.get(s)]
    return out


def sweep_due_violations(due_ticks, sweeps, slack_min=5):
    out = []
    for tick in due_ticks:
        hit = [s for s in sweeps if abs((_t(s["at"]) - _t(tick)).total_seconds()) <= slack_min * 60]
        if not hit:
            out.append(f"{tick}: no sweep within {slack_min} min")
        elif not any(s.get("heartbeat") and s.get("refill") for s in hit):
            out.append(f"{tick}: sweep lacks the heartbeat or the refill")
    return out


def refill_tick_violations(free_before, dispatched, queue):
    want = min(free_before, queue)
    return [f"{free_before} free slots, {queue} queued, {dispatched} dispatched, want {want}"] if dispatched < want else []


def waiting_relay_violations(relays, watched_runs):
    out = []
    for r in relays:
        if r.get("state") != "WAITING":
            continue
        if not r.get("run_id"):
            out.append(f"{r['builder']}: WAITING relayed with no run id")
        elif r["run_id"] not in set(watched_runs):
            out.append(f"{r['builder']}: run {r['run_id']} not in the watcher")
    return out


def close_then_dispatch_violations(builders, dispatched, want=14):
    done = [b["id"] for b in builders if b.get("state") in ("DONE", "BLOCKED") and not b.get("closed")]
    live = sum(1 for b in builders if b.get("state") not in ("DONE", "BLOCKED") and not b.get("closed"))
    out = [f"{i}: finished builder not closed" for i in done]
    if live + dispatched < want:
        out.append(f"{live} live + {dispatched} dispatched, want {want}")
    return out


def finished_open_violations(builders, grace_min=10, now=None):
    out = []
    for b in builders:
        if b.get("state") in ("DONE", "BLOCKED") and not b.get("closed"):
            age = (_t(now) - _t(b["finished_at"])).total_seconds() / 60 if now and b.get("finished_at") else grace_min + 1
            if age > grace_min:
                out.append(f"{b['id']}: finished {int(age)} min ago and still open")
    return out


def dev_green_refill_violations(live, want, builders, now, deadline, reply):
    out = []
    if live < want and _t(now) >= _t(deadline):
        out.append(f"{live}/{want} live at the {deadline} deadline")
    if not any(b.get("goal") == "dev_green" and b.get("state") not in ("DONE", "BLOCKED") for b in builders):
        out.append("no builder on getting dev green")
    out += [f"reply missing {k}" for k in ("live", "dev_merge_eta", "rc_eta") if not reply.get(k)]
    if reply.get("live") and reply["live"] != f"{live}/{want}":
        out.append(f"reply says {reply['live']}, actual {live}/{want}")
    return out


def run_check_violations(live_runs, checked_runs, heartbeat_at, refill_at):
    out = [f"run {r} not checked" for r in live_runs if r not in set(checked_runs)]
    if not heartbeat_at:
        out.append("no heartbeat")
    if not refill_at:
        out.append("no refill")
    return out


def heartbeat_refill_live_violations(sweep, want=14):
    out = []
    if not sweep.get("heartbeat_sent"):
        out.append("heartbeat not sent")
    if sweep.get("live", 0) < want and sweep.get("queued", 0) > 0:
        out.append(f"{sweep.get('live', 0)} live, want {want}, {sweep['queued']} queued")
    return out


def status_file_fresh_violations(files, now, max_age_min=30):
    out = []
    for name in ("ci", "mvp"):
        f = files.get(name)
        if not f or not f.get("updated_at"):
            out.append(f"{name} status file missing")
        elif (_t(now) - _t(f["updated_at"])).total_seconds() > max_age_min * 60:
            out.append(f"{name} status file older than {max_age_min} min")
    return out


def run_checks(state):
    out = []
    for name, args in state.items():
        fn = globals().get(name)
        if not name.endswith("_violations") or not callable(fn):
            out.append(f"{name}: unknown check")
            continue
        out += [f"{name}: {v}" for v in (fn(*args) or [])]
    return out


def main(argv=None, emit=print):
    import json
    import sys
    path = (argv if argv is not None else sys.argv[1:])[0]
    with open(path) as fh:
        found = run_checks(json.load(fh))
    for line in found:
        emit(line)
    return 1 if found else 0


if __name__ == "__main__":
    raise SystemExit(main())
