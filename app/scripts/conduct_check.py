import datetime, sys


def missing_from_asks(items, asks_text):
    return [i for i in items if i.lower() not in asks_text.lower()]


def deadline_breach(deadline, now, run_ids, profiles):
    if now <= deadline or run_ids:
        return None
    return "split the walks across two profiles" if len(set(profiles)) < 2 else "run ids missing past the deadline"


def walk_waits_on_owned_table(plan):
    return bool(plan.get("waits_on_sp_table")) and not plan.get("discover_session_unvalued_row")


def unexplained_wipes(wipes, log_text, issue_ids):
    return [w["id"] for w in wipes if w["id"] not in log_text or w["id"] not in issue_ids]


def escalation_gaps(done, now, deadline, state_md, builder):
    if done or now <= deadline:
        return []
    gaps = []
    if "why" not in state_md.lower():
        gaps.append("no reason recorded in state.md")
    if builder.get("model") != "opus" or builder.get("tag") != "gate-failed-twice":
        gaps.append("no Opus gate-failed-twice builder")
    if len(builder.get("evidence", [])) < 2:
        gaps.append("both failed walks' evidence missing")
    return gaps


def strike16_gaps(done, ls_remote_sha, now, close_by, builder, rows_owned):
    if done and ls_remote_sha:
        return []
    gaps = []
    if now > close_by:
        if builder.get("model") != "opus" or builder.get("tag") != "gate-failed-twice":
            gaps.append("no Opus gate-failed-twice builder")
        if not {"REQ-800", "REQ-608 R03"} <= set(rows_owned):
            gaps.append("builder does not own REQ-800 and REQ-608 R03")
    return gaps


ACTIONABLE = ("DONE", "BLOCKED", "STALLED")


def needs_action(builders):
    return sorted(b["id"] for b in builders if b["state"] in ACTIONABLE)


def is_stalled(last_output, now, limit_min=20):
    return (now - last_output) > datetime.timedelta(minutes=limit_min)


def sweep_violations(sweep):
    bad = []
    if sweep.get("agent") != "scout" or sweep.get("model") != "haiku":
        bad.append("sweep is not a Haiku scout")
    if sweep.get("calls", 1) != 1:
        bad.append("sweep is not one call")
    return bad


def sweep_due(last_sweep, now, every_min=10):
    return (now - last_sweep) >= datetime.timedelta(minutes=every_min)


def unacted_findings(findings, actions):
    return [f for f in findings if f not in actions]


def handoff_gaps(merged_clean, builder, evidence, now, deadline):
    if merged_clean or now <= deadline:
        return []
    gaps = []
    if builder.get("model") != "sonnet":
        gaps.append("not handed to a Sonnet builder")
    if not evidence:
        gaps.append("handoff carries no evidence")
    return gaps


def paused_work(builders):
    return sorted(b["id"] for b in builders if b["state"] in ("PAUSED", "STOPPED"))


def missed_ticks(times, every_min=10):
    limit = datetime.timedelta(minutes=every_min * 1.5)
    return [b for a, b in zip(times, times[1:]) if b - a > limit]


def selfwake_report(builders, now, last_output):
    stalled = [b["id"] for b in builders if b["id"] in last_output and is_stalled(last_output[b["id"]], now)]
    return {"act": needs_action(builders), "stalled": stalled, "paused": paused_work(builders)}


def ceiling_violations(live, ceiling, stopped, refilled):
    bad = []
    if stopped:
        bad.append("a builder was stopped to meet the ceiling")
    if refilled and live >= ceiling:
        bad.append("builder refilled at or above the ceiling")
    return bad


def beat_late(last_beat, now, due):
    return last_beat < due <= now


def sweep_line(report):
    return f"sweep: act {','.join(report['act']) or 'none'}; stalled {','.join(report['stalled']) or 'none'}"


def unrelayed_waiting(reports, relays):
    return sorted(r["id"] for r in reports if r["state"] == "WAITING" and r["id"] not in relays)


def beat_fill_gaps(beat, live, target=14):
    gaps = []
    if live < target:
        gaps.append(f"fill {target - live} more builders")
    if not beat.get("features"):
        gaps.append("beat lacks features")
    if not beat.get("rc_eta"):
        gaps.append("beat lacks RC ETA")
    return gaps


def done_without_ci(done_branches, ci_runs):
    return sorted(b for b in done_branches if b not in ci_runs)


def ended_not_redispatched(runs):
    return sorted(r["id"] for r in runs if r["ended"] and not r.get("redispatched"))


def unrelayed_reports(reports, relays):
    return sorted(r["id"] for r in reports if r["state"] in ("DONE", "BLOCKED", "WAITING") and r["id"] not in relays)


def decided_test_edits(changed_files, decided_tests):
    return sorted(f for f in changed_files if f in decided_tests)


def partial_without_continuation(reports, dispatched):
    return sorted(r["id"] for r in reports if r["state"] == "PARTIAL" and r["id"] not in dispatched)


def ci_compare_gaps(done_sha, ci, baselines):
    gaps = []
    if done_sha not in ci:
        gaps.append("no full CI on the SHA")
    if not baselines:
        gaps.append("no baseline to compare")
    return gaps


def ci_submit_gaps(branch, submitted, baseline_run):
    gaps = []
    if branch not in submitted:
        gaps.append("branch CI not submitted")
    if not baseline_run:
        gaps.append("dev baseline missing")
    return gaps


def walk_redispatch_gaps(dispatch):
    return [k for k in ("build_run", "app", "row") if not dispatch.get(k)]


def pass_without_ci_merge(walks, ci_green, merged):
    return sorted(w for w in walks if w not in ci_green or w not in merged)


def gated_walk_gaps(next_walk, started, viewports):
    gaps = []
    if next_walk.get("gate") not in started:
        gaps.append("gate not started")
    if set(viewports) != {"1440x900", "1280x800"}:
        gaps.append("both viewports not reviewed")
    return gaps


def rc_walk_gaps(rcs, walks):
    ok = {w["rc"] for w in walks if w.get("enforced") and w.get("result") == "PASS"}
    return sorted(r for r in rcs if r not in ok)


def refused_walk_gaps(refused, asks_text, row_states, redispatched):
    gaps = []
    for r in refused:
        if r.lower() not in asks_text.lower():
            gaps.append("%s not in amr-asks" % r)
        if row_states.get(r) in ("DONE", "SUPERSEDED"):
            gaps.append("%s closed without approval" % r)
        if r in redispatched:
            gaps.append("%s re-dispatched after refusal" % r)
    return gaps


CHECKS = {}


def run(rid, *args):
    return CHECKS[rid](*args)

def selfwake_gaps(report, actions):
    gaps = ["no action on %s" % b for b in report["act"] + report["stalled"] if b not in actions]
    gaps += ["paused: %s" % b for b in report["paused"]]
    return gaps

CHECKS["REQ-1079"] = selfwake_gaps

def handshake_gaps(received):
    gaps = []
    if not received.get("received"):
        gaps.append("no RECEIVED handshake")
    if received.get("counts") != received.get("handoff_counts"):
        gaps.append("HANDOFF counts do not match")
    if not received.get("go_sent"):
        gaps.append("GO not sent")
    return gaps

CHECKS["REQ-1082"] = handshake_gaps

def go_ack_gaps(ack, project):
    gaps = []
    if ack.get("owns", "").lower() != project.lower():
        gaps.append("GO ACK does not say it owns %s" % project)
    if not ack.get("predecessor_idle"):
        gaps.append("predecessor not idle")
    return gaps

CHECKS["REQ-1083"] = go_ack_gaps

def stall_message_gaps(last_output, now, messages, limit_min=20):
    return ["%s silent and not messaged" % b for b, t in sorted(last_output.items()) if is_stalled(t, now, limit_min) and b not in messages]

CHECKS["REQ-1104"] = stall_message_gaps

def handover_gaps(h):
    gaps = handshake_gaps(h)
    if not h.get("go_ack"):
        gaps.append("no GO ACK")
    if h.get("old_crons"):
        gaps.append("old crons not deleted: %s" % ",".join(h["old_crons"]))
    return gaps

CHECKS["REQ-1115"] = handover_gaps

def stallcheck_gaps(check_times, now, every_min=10):
    times = sorted(check_times)
    gaps = ["stallcheck missed between %s and %s" % (a.strftime("%H:%M"), b.strftime("%H:%M")) for a, b in zip(times, times[1:]) if b - a > datetime.timedelta(minutes=every_min * 1.5)]
    if not times or now - times[-1] > datetime.timedelta(minutes=every_min * 1.5):
        gaps.append("stallcheck overdue")
    return gaps

CHECKS["REQ-1118"] = stallcheck_gaps

def refill_reply_gaps(reply, target=14):
    gaps = []
    if reply.get("live") is None or reply.get("target") != target:
        gaps.append("reply lacks live N/%d" % target)
    if not reply.get("beat_posted"):
        gaps.append("no beat posted")
    gaps += ["refilled with %s work" % s for s in reply.get("refill_severities", []) if s not in ("feature", "Critical", "High")]
    return gaps

CHECKS["REQ-1140"] = refill_reply_gaps

def stallcheck_handover_gaps(live, handed_over, handover_pending):
    if not handover_pending:
        return []
    return ["%s not handed to the next coordinator" % b for b in sorted(live) if b not in handed_over]

CHECKS["REQ-1143"] = stallcheck_handover_gaps

def resume_post_gaps(post, target=14):
    gaps = []
    if post.get("live") != target:
        gaps.append("live %s/%d" % (post.get("live"), target))
    if post.get("dead_open"):
        gaps.append("dead builders not closed: %s" % ",".join(post["dead_open"]))
    for key in ("ls_remote", "features_done", "rc_eta"):
        if not post.get(key):
            gaps.append("post lacks %s" % key)
    return gaps

CHECKS["REQ-1144"] = resume_post_gaps

def refill_first_gaps(actions, post_time, deadline):
    gaps = []
    if not actions or actions[0] != "refill":
        gaps.append("refill was not the first action")
    if post_time is None or post_time > deadline:
        gaps.append("status post missed the deadline")
    return gaps

CHECKS["REQ-1145"] = refill_first_gaps

def go_orders_gaps(ordered, done):
    return ["%s not done" % o for o in ordered if o not in done]

CHECKS["REQ-1185"] = go_orders_gaps

def checkpoint_post_gaps(post, slots_ordered, deadline):
    gaps = []
    if post.get("slots_filled", 0) < slots_ordered:
        gaps.append("only %d of %d slots filled" % (post.get("slots_filled", 0), slots_ordered))
    for key in ("features_done", "rc_eta"):
        if not post.get(key):
            gaps.append("post lacks %s" % key)
    if post.get("at") is None or post["at"] > deadline:
        gaps.append("post missed the deadline")
    return gaps

CHECKS["REQ-1186"] = checkpoint_post_gaps


def _revive(v):
    if isinstance(v, str):
        try:
            return datetime.datetime.fromisoformat(v)
        except ValueError:
            return v
    if isinstance(v, list):
        return [_revive(x) for x in v]
    if isinstance(v, dict):
        return {k: _revive(x) for k, x in v.items()}
    return v


def main(argv):
    import json
    gaps = run(argv[1], *[_revive(json.loads(a)) for a in argv[2:]])
    print(json.dumps(gaps))
    return 1 if gaps else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
