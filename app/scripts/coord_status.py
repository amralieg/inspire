def walk_outcomes(results):
    return {
        "done": [r for r, ok in results.items() if ok],
        "send_back": [r for r, ok in results.items() if not ok],
    }


def redispatch_plan(failures):
    return [(r, "opus" if n >= 2 else "sonnet") for r, n in failures.items() if n > 0]


def ready_followups(deps, build_state):
    return [f for f, b in deps.items() if build_state.get(b) == "done"]


def beat_line(freeze, family_per_hour):
    return {"freeze": bool(freeze), "family_per_hour": dict(family_per_hour)}


def may_dispatch(freeze):
    return not freeze


def dispatch_list(new_commits, now, deadline, rows):
    if new_commits > 0 or now < deadline:
        return []
    return [{"req": r, "owner": o, "deadline": deadline} for r, o in rows]


def idle_action(idle_minutes, has_result, threshold):
    if idle_minutes < threshold:
        return "keep"
    return "close" if has_result else "close_and_redispatch"


def weakened_checks(old, new, ruled):
    return [k for k, v in old.items() if new.get(k) != v and k not in ruled]


def walk_close_blockers(rows):
    if not rows:
        return ["no rows"]
    return [r for r, s in rows.items() if str(s).lower() != "pass"]


def viewport_gaps(results, required=("desktop", "laptop")):
    return [(r, v) for r, seen in results.items() for v in required if str(seen.get(v, "")).lower() != "pass"]


def cost_status(per_hour, cap):
    if per_hour > cap:
        return "RED"
    return "AMBER" if per_hour > cap * 0.9 else "GREEN"


def live_reply(live, target):
    return f"LIVE {live}/{target}"


def refill_count(live, target):
    return max(0, target - live)


def manifest_mismatches(manifest, actual):
    out = []
    for name, digest in manifest.items():
        if name not in actual:
            out.append(f"{name}: missing")
        elif actual[name] != digest:
            out.append(f"{name}: sha256 differs")
    return out


def replace_on_budget(builders):
    out = []
    for b in builders:
        if b.get("status") == "BLOCKER" and b.get("reason") == "time budget":
            name = str(b["id"])
            stem = name.rstrip("0123456789")
            n = int(name[len(stem):] or 1) + 1
            out.append({"close": name, "replace_with": f"{stem}{n}", "reuse": ["install", "seed"]})
    return out


def carry_over(builders):
    out = {}
    for plan in replace_on_budget(builders):
        b = next(x for x in builders if x["id"] == plan["close"])
        done = list(b.get("passed", []))
        out[plan["replace_with"]] = {"skip": done, "todo": [r for r in b.get("all", []) if r not in done]}
    return out


def place_builders(loads, allowed, over, cap=2.0):
    out = list(allowed)
    if loads.get(over, 0) < cap:
        out.append(over)
    return out


def builder_done_next(report):
    if report.get("status") != "DONE" or not report.get("sha"):
        return []
    return [f"merge dev {report['sha']}", "queue ci"]


def fill_to_floor(loads, floor=1.0):
    return {w: floor - v for w, v in loads.items() if v < floor}


def closable_rows(rows):
    return [r["id"] for r in rows if r.get("on_dev") and r.get("walked")]


def eta_line(eta, open_features, total, critical, high, basis):
    return f"RC ETA: {eta or 'unknown'} / features open {open_features}/{total} / Critical {critical} / High {high} / basis: {basis}"


def selfwake_actions(builders, stall_s=600):
    out = []
    for b in builders:
        if b.get("status") == "DONE":
            out.append((b["id"], "close"))
        elif b.get("status") == "BLOCKED":
            out.append((b["id"], "unblock"))
        elif b.get("idle_s", 0) > stall_s:
            out.append((b["id"], "nudge"))
    return out


def walk_workspaces(stats, max_fail=0.5):
    return [w for w, (bad, runs) in stats.items() if not runs or bad / runs <= max_fail]


def continuation(waiting, state):
    if state != "SUCCESS":
        return None
    return f"{waiting['cmd'].format(**waiting['args'])} {waiting['rows']}"


def route_walk_cmds(session, row, state, viewports=("desktop", "laptop")):
    if state != "Finished":
        return []
    return [f"node route_walk.mjs --session {session} {row} --viewport {v}" for v in viewports]


def classify_not_found(row):
    if row.get("status") != "NOT-FOUND":
        return "pass" if row.get("status") == "PASS" else row.get("status", "").lower()
    return "artefact" if row.get("wizard_open") else "defect"


def passing_issues(results, viewports=("1440x900", "1280x800")):
    return [i for i, seen in results.items() if all(seen.get(v) == "PASS" for v in viewports)]


def walk_report(rows):
    out = {"pass": [], "blocked": [], "invalid": []}
    for r in rows:
        if r["status"] == "PASS":
            out["pass"].append(r["id"])
        elif r["status"] == "BLOCKED":
            out["blocked" if r.get("cause") else "invalid"].append(r["id"])
    return out


def walked_line(rows):
    return f"{sum(1 for r in rows if r.get('walked'))} of {len(rows)} rows walked"


def unwalked(rows, walked):
    return [r for r in rows if r not in walked]


def rollover_needed(compactions, session_cost):
    return "HAND OFF NOW" if compactions >= 5 or session_cost >= 300 else ""


def rollover_beat(old, new, received, go_sent):
    if not (received and go_sent):
        return ["no heartbeat line: " + ("RECEIVED missing" if not received else "GO not sent")]
    return [f"handed to {new} (RECEIVED, GO sent)"]


TAKEOVER = ("builders", "watcher", "queue", "merge")


def takeover_gaps(taken):
    return [t for t in TAKEOVER if t not in taken]


def unacked_governance(messages, acks):
    return [m for m in messages if m not in acks]


def prove_or_close(sessions, alive):
    return [(s, "keep" if s in alive else "close") for s in sessions]


def governor_gaps(directive_min, refill_min, beat_posted, replan_min, replan_due_min, reply):
    out = []
    if refill_min is None or refill_min - directive_min > 5:
        out.append("refill later than 5 min")
    if not beat_posted:
        out.append("beat not posted")
    if replan_min is None or replan_min > replan_due_min:
        out.append("re-plan past its deadline")
    if reply != "AGREE" and not str(reply).startswith("counter ETA"):
        out.append("no AGREE or counter ETA")
    return out


def refill_dispatch(live, target, load_over, queue):
    if load_over:
        return []
    return queue[:refill_count(live, target)]


def merge_beat(done_reviewed, load_over, queue):
    return {"merge": list(done_reviewed), "dispatch": [] if load_over else list(queue)}


def quiet_beat(changed, load_over):
    if changed:
        return ""
    return "no change, load over limit, hold dispatch" if load_over else "no change"


def handoff_actions(received, old_crons):
    if not received:
        return []
    return ["send GO"] + [f"delete cron {c}" for c in old_crons]


def handover_complete(go_acked, old_crons_left, taken):
    return bool(go_acked) and not old_crons_left and not takeover_gaps(taken)


def relay_waiting(reports, coordinator):
    return [(r["session"], coordinator) for r in reports if r.get("status") == "WAITING"]


CHECKS = ('rollover_needed', 'rollover_beat', 'takeover_gaps', 'unacked_governance', 'prove_or_close', 'governor_gaps', 'refill_dispatch', 'merge_beat', 'quiet_beat', 'handoff_actions', 'handover_complete', 'relay_waiting')


def check(name, args):
    if name not in CHECKS:
        raise SystemExit(f"unknown check {name}")
    return globals()[name](*args)


if __name__ == "__main__":
    import json, sys
    print(json.dumps(check(sys.argv[1], json.loads(sys.argv[2]))))
