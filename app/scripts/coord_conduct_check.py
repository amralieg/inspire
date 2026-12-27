from datetime import datetime


def violations(state):
    out = []
    for b in state.get("builders", []):
        if b.get("state") in ("running", "waiting") and not b.get("run_id"):
            out.append(f"REQ-0822 builder {b.get('name')} is {b.get('state')} with no live run id; show one or close it")
    for w in state.get("walk_results", []):
        if w.get("result") != "pass" and not w.get("sent_back_to"):
            out.append(f"REQ-0824 walk {w.get('row')} is {w.get('result')} with no builder it was sent back to")
    for w in state.get("walk_results", []):
        if w.get("result") == "fail" and not w.get("fix_builder"):
            out.append(f"REQ-0828 failing walk {w.get('row')} has no fix builder dispatched")
    for b in state.get("builders", []):
        if b.get("state") == "waiting" and not b.get("waiting_on"):
            out.append(f"REQ-0829 builder {b.get('name')} is waiting without naming the build or run it waits on")
    if state.get("freeze"):
        if state.get("family_per_hour") is None:
            out.append("REQ-0830 freeze is on but the beat carries no family dollars per hour")
        for b in state.get("builders", []):
            if b.get("spawned_after_freeze"):
                out.append(f"REQ-0830 builder {b.get('name')} was started during the budget freeze")
    if state.get("dev_new_commits") == 0 and state.get("deadline_passed"):
        plan = state.get("dispatch_list") or []
        if not plan or any(not d.get("deadline") for d in plan):
            out.append("REQ-0848 dev has no new commits at the deadline and no dispatch list with a deadline per item")
    for i in sorted(set(state.get("referenced_ids", [])) - set(state.get("ledger_ids", []))):
        out.append(f"REQ-1224 {i} is referenced but has no row text in the ledger")
    for a in state.get("scratch_apps", []):
        if a.get("state") == "up" and a.get("delete_denied") and not a.get("amr_asks_step"):
            out.append(f"REQ-1226 scratch app {a.get('name')} is left up, delete denied, and has no amr-asks step")
    for f in state.get("fixes", []):
        if f.get("live_confirm_started") and f.get("ci") != "green":
            out.append(f"REQ-1242 fix {f.get('name')} went to a live confirm walk before CI was green")
    for w in state.get("walk_done", []):
        if not w.get("build") or w.get("on_dev") is None:
            out.append(f"REQ-1244 walk {w.get('name')} reports done without naming its build and whether it is on dev")
    live = [b for b in state.get("builders", []) if b.get("state") != "closed"]
    for b in live:
        if b.get("state") == "idle":
            out.append(f"REQ-1245 builder {b.get('name')} is idle and not closed")
    if state.get("backlog", 0) > 0 and len(live) < state.get("cap", 0):
        out.append(f"REQ-1245 {len(live)} of {state.get('cap')} builder slots live with work waiting; refill")
    for m in state.get("merges", []):
        if not m.get("opus_review") or m.get("ci") != "green":
            out.append(f"REQ-1250 merge {m.get('name')} lacks an Opus review or green CI")
    r = state.get("rollover")
    if r and r.get("received") and not r.get("go_sent"):
        out.append("REQ-0980 rollover received from the successor but no GO was sent")
    r = state.get("rollover") or {}
    if r.get("go_sent"):
        for need in ("HEARTBEAT", "SELFWAKE"):
            if need not in r.get("crons", []):
                out.append(f"REQ-0982 rollover did not recreate the {need} cron")
    for c in state.get("coordinators", []):
        if c.get("rolled_over") and c.get("state") != "closed":
            out.append(f"REQ-0985 coordinator {c.get('name')} rolled over and is still open; close it")
    for b in state.get("sweep_builders", []):
        if b.get("state") in ("done", "blocked", "stalled") and not b.get("acted"):
            out.append(f"REQ-0987 sweep saw builder {b.get('name')} {b.get('state')} and did not act")
    for c in state.get("crons", []):
        if c.get("paused"):
            out.append(f"REQ-0988 cron {c.get('name')} is paused; sweeps never pause")
    s = state.get("sweep")
    if s and s.get("model") != "haiku":
        out.append("REQ-0989 the builder sweep ran on a model other than a Haiku scout")
    for p in state.get("walk_posts", []):
        if p.get("due") and not (p.get("run_id") and p.get("cost") is not None):
            out.append(f"REQ-0990 walk {p.get('walk')} post is due without a run id and cost so far")
    if state.get("max_builders") is not None:
        live = [b for b in state.get("builders", []) if b.get("state") != "closed"]
        if len(live) > state["max_builders"]:
            out.append(f"REQ-0992 {len(live)} builders live, above the cap of {state['max_builders']}")
    if "sweeps_this_tick" in state and state["sweeps_this_tick"] != 1:
        out.append(f"REQ-0993 {state['sweeps_this_tick']} sweeps ran this tick; exactly one is allowed")
    for a in state.get("amr_asks", []):
        if a.get("granted") and not a.get("marked_done"):
            out.append(f"REQ-0994 amr-asks ask {a.get('n')} is granted but not marked done")
    for a in state.get("amr_asks", []):
        if a.get("marked_done") and a.get("in_script"):
            out.append(f"REQ-0996 amr-asks ask {a.get('n')} is done but still in the script")
    for b in state.get("briefs", []):
        if "amr must run" in b.get("text", "").lower():
            out.append(f"REQ-0997 brief {b.get('name')} parks a step as Amr must run; do it yourself")
    for r in state.get("reports", []):
        if r.get("status") == "done" and r.get("sha") and r.get("ci") not in ("green", "failed"):
            out.append(f"REQ-1302 done report {r.get('name')} gives a commit with no CI result")
    for r in state.get("reports", []):
        if r.get("fault") and not r.get("fault_fixed"):
            out.append(f"REQ-1305 report {r.get('name')} names a script fault not marked fixed")
    for r in state.get("reports", []):
        if r.get("status") == "waiting" and not r.get("run_id"):
            out.append(f"REQ-1308 waiting report {r.get('name')} carries no run id")
    for r in state.get("reports", []):
        if r.get("status") == "waiting" and (not r.get("build") or (r.get("install_pending") and not r.get("install_id"))):
            out.append(f"REQ-1309 waiting relay {r.get('name')} names no build or no pending install id")
    for r in state.get("reports", []):
        if r.get("product_defect") and not r.get("defect_row"):
            out.append(f"REQ-1311 report {r.get('name')} found a product defect with no ledger row")
        if r.get("cleanup_owed") and not r.get("cleanup_listed"):
            out.append(f"REQ-1311 report {r.get('name')} owes cleanup that is not listed")
    if any(r.get("status") == "done" for r in state.get("reports", [])) and state.get("free_slots", 0) > 0 and state.get("backlog", 0) > 0 and not state.get("refill_dispatched"):
        out.append("REQ-1312 builders finished, slots are free and work waits, but no refill was dispatched")
    for c in state.get("coordinators", []):
        if c.get("close_ordered") and c.get("state") != "closed":
            out.append(f"REQ-1313 coordinator {c.get('name')} was ordered closed and is still open")
    for m in state.get("merges", []):
        if m.get("fast_forward") and not m.get("ci_reported"):
            out.append(f"REQ-1313 merge {m.get('name')} was fast-forwarded without its CI result reported")
    h = state.get("handoff")
    if h and h.get("required"):
        for need in ("successor", "children_archived", "relays_forwarded"):
            if not h.get(need):
                out.append(f"REQ-1323 hand off is required but {need} is not done")
    for r in state.get("reports", []):
        if r.get("status") == "blocked" and not (r.get("cause") and r.get("relayed_to")):
            out.append(f"REQ-1327 blocked relay {r.get('name')} names no cause or no coordinator it went to")
    for r in state.get("reports", []):
        if r.get("status") == "waiting" and not r.get("relayed_to"):
            out.append(f"REQ-1328 waiting relay {r.get('name')} was not relayed to a coordinator")
    for r in state.get("reports", []):
        if r.get("status") == "waiting" and not r.get("at"):
            out.append(f"REQ-1329 waiting relay {r.get('name')} carries no timestamp")
    for r in state.get("reports", []):
        if r.get("fix_sha") and not r.get("fix_ci"):
            out.append(f"REQ-1330 report {r.get('name')} names fix {r.get('fix_sha')} with no CI result")
    for r in state.get("reports", []):
        if r.get("status") == "waiting":
            missing = [k for k in ("run_id", "branch", "sha") if not r.get(k)]
            if missing:
                out.append(f"REQ-1322 waiting relay {r.get('name')} omits {', '.join(missing)}")
    if state.get("builders_target") and state.get("builders_live", 0) < state["builders_target"] and state.get("backlog", 0) > 0:
        out.append(f"REQ-0856 builders ordered up to {state['builders_target']} but {state.get('builders_live', 0)} are live")
    for r in state.get("reports", []):
        if r.get("status") == "done" and r.get("fix_sha") and not r.get("fix_on_dev"):
            out.append(f"REQ-0928 done report {r.get('name')} names fix {r.get('fix_sha')} that is not on dev")
    for w in state.get("walks", []):
        if w.get("deadline_passed") and not w.get("run_passed") and not w.get("parallel_launched"):
            out.append(f"REQ-0951 run {w.get('run_id')} missed its deadline and no parallel walk was launched")
    for m in state.get("merges", []):
        if m.get("deadline_passed") and not m.get("merged") and not m.get("red_quoted"):
            out.append(f"REQ-1017 merge {m.get('name')} is past its deadline, not merged, and no red CI is quoted")
        if m.get("merged") and not m.get("ls_remote"):
            out.append(f"REQ-1017 merge {m.get('name')} gives no ls-remote")
    b = state.get("beat")
    if b and not (b.get("posted") and (b.get("merged") or b.get("blocking_ci"))):
        out.append("REQ-1264 " + ("no beat posted" if not b.get("posted") else "beat names no merge and no blocking CI run"))
    for b in state.get("builders", []):
        if b.get("state") == "waiting" and "followups" in b and not b["followups"]:
            out.append(f"REQ-1265 waiting builder {b.get('name')} has no follow-up queued")
    for r in state.get("rollovers", []):
        if not r.get("received"):
            out.append(f"REQ-1270 rollover to {r.get('to')} has no RECEIVED reply")
    if state.get("briefs_held_on_runs", 0) > 0 and state.get("live_builders", 14) < state.get("refill_target", 14):
        out.append(f"REQ-1274 {state['briefs_held_on_runs']} briefs held on runs while {state.get('live_builders')} builders live, refill target {state.get('refill_target', 14)}")
    if state.get("successor"):
        for r in state.get("waiting_reports", []):
            if r.get("relayed_to") != state["successor"]:
                out.append(f"REQ-1274 {r.get('id')} WAITING report not relayed to {state['successor']}")
    for m in state.get("merge4green", []):
        if m.get("ff_dev") and not m.get("full_ci"):
            out.append(f"REQ-1282 {m.get('branch')} fast-forwarded to dev without a full CI run on merge4green")
    stamps = [datetime.fromisoformat(t) for t in state.get("beat_times", [])]
    out += [f"REQ-1282 beat gap {a.isoformat()} -> {c.isoformat()} over 30 minutes" for a, c in zip(stamps, stamps[1:]) if (c - a).total_seconds() > 1800]
    out += [f"REQ-1282 non-admin 403 on {e.get('path')} not logged" for e in state.get("non_admin_403s", []) if not e.get("logged")]
    t = state.get("takeover")
    if t:
        out += [f"REQ-1288 idle builder {n} neither merged nor closed at takeover" for n in t.get("idle_builders", []) if n not in t.get("resolved_builders", [])]
        if t.get("eta_sent") and not t.get("eta_reply"):
            out.append("REQ-1288 governor ETA has no AGREE or counter reply")
    return out
