from datetime import datetime


import re
import time

import builder_sweep
import governance_ops_check

OPUS_TASKS = ("design", "hard", "gate-failed-twice", "review", "spec", "tests")



FINISHED_BUILDER_STATES = ("done", "finished", "blocked", "failed")


def violations(state, fleet=False, now=None):
    now = time.time() if now is None else now
    out = []
    for bid in builder_sweep.briefs_without_cleanup_rule(state.get("builders", [])):
        out.append(f"REQ-1191 builder {bid} brief lacks the cleanup rule: {builder_sweep.CLEANUP_RULE}")
    for b in state.get("builders", []):
        if b.get("state") in ("running", "waiting") and not b.get("run_id"):
            out.append(f"REQ-0822 builder {b.get('name')} is {b.get('state')} with no live run id; show one or close it")
    for w in state.get("walk_results", []):
        if w.get("result") != "pass" and not w.get("sent_back_to"):
            out.append(f"REQ-0824 walk {w.get('row')} is {w.get('result')} with no builder it was sent back to")
    for w in state.get("walk_results", []):
        if w.get("result") == "fail" and not w.get("fix_builder"):
            out.append(f"REQ-0828 failing walk {w.get('row')} has no fix builder dispatched")
    for l in state.get("lanes", []):
        if l.get("ci_new") == 0 and not l.get("merged_sha"):
            out.append(f"REQ-0845 lane {l.get('name')} reports new=0 and is not merged; merge it")
    for b in state.get("builders", []):
        if b.get("state") == "waiting" and not b.get("waiting_on"):
            out.append(f"REQ-0829 builder {b.get('name')} is waiting without naming the build or run it waits on")
    if not isinstance(state.get("hour"), dict) and state.get("last_dev_merge_age_s", 0) > 3600:
        out.append(f"REQ-1192 no merge to dev for {state['last_dev_merge_age_s'] // 60} minutes; one merge per hour is owed, this hour is red")
    if state.get("features_done") is not None and state.get("features_target") and state["features_done"] < state["features_target"]:
        out.append(f"REQ-1192 features done {state['features_done']} is under the target {state['features_target']}")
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
        if b.get("state") == "done" and not b.get("archived"):
            out.append(f"REQ-1583 builder {b.get('name')} is done and not archived")
        if b.get("state") == "done" and not b.get("result_read"):
            out.append(f"REQ-1583 builder {b.get('name')} is done and its result was not read")
    if state.get("cap") and state.get("backlog", 0) > 0 and len(live) < state["cap"] and state.get("ready_briefs", state["cap"]) < state["cap"]:
        out.append(f"REQ-1240 {state.get('ready_briefs')} of {state['cap']} ready briefs; write more")
    slots = state.get("slots") or {}
    if fleet or slots or any(k in state for k in ("cap", "ready", "refill_cron_min")):
        cap = state.get("cap")
        ready = state["ready"] if state.get("ready") is not None else slots.get("ready")
        queue = {"ready": ready or [], "ready_min": slots["ready_min"] if slots.get("ready_min") is not None else cap}
        need_cap = queue["ready_min"] is None or (state.get("backlog") or 0) > 0
        have = {"cap": cap if need_cap else 0, "backlog": state.get("backlog"), "ready": ready, "refill_cron_min": state.get("refill_cron_min")}
        missing = [k for k, v in have.items() if v is None]
        if missing:
            out.append(f"REQ-1245 REQ-1235 REQ-1236 REQ-1238 conduct state omits {', '.join(missing)}")
        else:
            for b in live:
                if str(b.get("state")).lower() in ("idle", "stalled", "done", "blocked", "failed", "superseded", "offline"):
                    out.append(f"REQ-1245 REQ-1235 REQ-1236 REQ-1238 builder {b.get('name')} is {b.get('state')} and not closed")
            active = [b for b in live if str(b.get("state")).lower() not in ("idle", "stalled", "done", "blocked", "failed", "superseded", "offline")]
            if state["backlog"] > 0 and len(active) < cap:
                out.append(f"REQ-1245 REQ-1235 REQ-1236 REQ-1154 {len(active)} of {cap} builder slots live with work waiting; refill")
            out += governance_ops_check.ready_queue_lines(queue, "REQ-1235 REQ-1238 {} of {} ready briefs")
            if state["refill_cron_min"] > 5:
                out.append(f"REQ-1235 REQ-1236 refill cron every {state['refill_cron_min']} min, want 5")
    for m in state.get("milestones", []):
        if m.get("deadline_at") is not None and m["deadline_at"] < now and not m.get("done"):
            out.append(f"REQ-0931 milestone {m.get('name')} passed its deadline and is not done")
    if len(state.get("criticals_named", [])) < state.get("criticals_open", 0):
        out.append(f"REQ-1245 {state['criticals_open']} Criticals open, {len(state.get('criticals_named', []))} named")
    for w in state.get("arclets", []):
        if str(w.get("state")).upper() == "ACTIVE" and not w.get("sessions") and not (w.get("owner") and w.get("work_or_stopped")):
            out.append(f"REQ-1605 arclet {w.get('name')} is active with no sessions and no named owner who stopped it or gave it work")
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
            out.append(f"REQ-0987 REQ-0939 sweep saw builder {b.get('name')} {b.get('state')} and did not act")
    for c in state.get("crons", []):
        if c.get("paused"):
            out.append(f"REQ-0988 cron {c.get('name')} is paused; sweeps never pause")
    s = state.get("sweep")
    if s and s.get("model") != "haiku":
        out.append("REQ-0989 the builder sweep ran on a model other than a Haiku scout")
    for p in state.get("polls", []):
        if not p.get("background") or not 0 < p.get("max_polls", 0) <= 60 or not p.get("exits_on_empty"):
            out.append(f"REQ-0911 poll {p.get('name')} must run in the background, stop within 60 polls and exit on an empty state")
    for p in state.get("walk_posts", []):
        if p.get("due") and not (p.get("run_id") and p.get("cost") is not None):
            out.append(f"REQ-0990 walk {p.get('walk')} post is due without a run id and cost so far")
    if state.get("max_builders") is not None:
        if len(live) > state["max_builders"]:
            out.append(f"REQ-0992 REQ-0959 {len(live)} builders live, above the cap of {state['max_builders']}; do not refill")
    if "sweeps_this_tick" in state and state["sweeps_this_tick"] != 1:
        out.append(f"REQ-0993 {state['sweeps_this_tick']} sweeps ran this tick; exactly one is allowed")
    for a in state.get("amr_asks", []):
        if a.get("granted") and not a.get("marked_done"):
            out.append(f"REQ-0994 amr-asks ask {a.get('n')} is granted but not marked done")
    for a in state.get("amr_asks", []):
        if a.get("marked_done") and a.get("in_script"):
            out.append(f"REQ-0996 amr-asks ask {a.get('n')} is done but still in the script")
    script = state.get("amr_asks_script")
    if script:
        try:
            with open(script, errors="replace") as fh:
                text = fh.read()
        except OSError:
            out.append(f"REQ-1254 amr-asks script {script} cannot be read; the check derives stdin and argument use from it")
        else:
            if re.search(r"^\s*read\b|\|\s*read\b", text, re.M):
                out.append("REQ-1254 amr-asks script reads stdin; under `!` there is no keyboard, take the answers as arguments")
            if not re.search(r"\$[1-9@*]|\$\{[1-9@*]", text):
                out.append("REQ-1254 amr-asks script takes no arguments; answers must come as arguments")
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
        if r.get("status") == "waiting" and not r.get("remaining"):
            out.append(f"REQ-1290 waiting report {r.get('name')} lists no remaining steps")
    for b in state.get("branches", []):
        if b.get("ci") == "green" and not b.get("landed"):
            out.append(f"REQ-1292 branch {b.get('name')} has green CI and is not landed; land it now")
    for d in state.get("denied_steps", []):
        if not d.get("in_asks_script"):
            out.append(f"REQ-1295 denied step {d.get('step')} is missing from the asks script")
    for r in state.get("runs", []):
        if isinstance(r, str):
            continue
        if not isinstance(r, dict):
            out.append(f"REQ-1298 runs entry {r!r} is neither a run id nor a run record")
            continue
        if r.get("ended") and not r.get("next_phase_dispatched"):
            out.append(f"REQ-1298 run {r.get('id')} ended and its next phase was not dispatched")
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
        live_open = [b.get("name") for b in state.get("builders", []) if b.get("state") in FINISHED_BUILDER_STATES and not b.get("closed")]
        for name in dict.fromkeys([*h.get("finished_left_open", []), *live_open]):
            out.append(f"REQ-1600 hand off leaves finished builder {name} open for the successor; close it first")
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
        if r.get("status") == "partial" and not r.get("remainder_queued"):
            out.append(f"REQ-1334 partial relay {r.get('name')} has a remainder that is not queued")
    for r in state.get("reports", []):
        if r.get("fix_sha") and not r.get("fix_ci"):
            out.append(f"REQ-1330 report {r.get('name')} names fix {r.get('fix_sha')} with no CI result")
    for r in state.get("reports", []):
        if r.get("status") == "waiting":
            missing = [k for k in ("run_id", "branch", "sha") if not r.get(k)]
            if missing:
                out.append(f"REQ-1322 waiting relay {r.get('name')} omits {', '.join(missing)}")
    target = state.get("builders_target") or state.get("governor_refill_to") or (14 if state.get("beat_done") else 0)
    if target and state.get("builders_live", 0) < target and state.get("backlog", 0) > 0:
        out.append(f"REQ-0856 REQ-1252 REQ-1401 builders ordered up to {target} but {state.get('builders_live', 0)} are live")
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
    for c in state.get("ci_compares", []):
        if not (c.get("commit") and c.get("baseline") and c.get("new_failures") is not None):
            out.append(f"REQ-0863 CI comparison {c.get('run')} names no commit, no baseline commit, or no new-failure list")
    for b in state.get("builders", []):
        if b.get("model") == "opus" and b.get("opus_task") not in OPUS_TASKS:
            out.append(f"REQ-0868 builder {b.get('name')} is on Opus with no permitted task tag ({b.get('opus_task')})")
    if state.get("burn_cap") is not None and state.get("burn_per_hour", 0) >= state["burn_cap"]:
        out.append(f"REQ-1014 burn {state['burn_per_hour']}/h is not under the cap of {state['burn_cap']}")
    r = state.get("refill")
    if r and r.get("candidates") and r.get("picked") != min(r["candidates"], key=lambda c: c["minutes_to_done"])["name"]:
        out.append(f"REQ-1014 refill picked {r.get('picked')}, not the feature with the fewest minutes to DONE")
    if r and state.get("max_builders") is not None and r.get("live_before", 0) >= state["max_builders"]:
        out.append("REQ-1014 refill dispatched a builder at the ceiling")
    done = {i for i, st in (state.get("ledger_states") or {}).items() if st == "DONE"}
    for i in state.get("required_done_rows", []):
        if i not in done:
            out.append(f"REQ-1019 {i} has no DONE row in the ledger")
    d = state.get("feature_done_deadline")
    if d and d.get("passed") and d.get("done", 0) < d.get("required", 1):
        out.append(f"REQ-1045 REQ-1054 {d.get('done', 0)} of {d.get('required', 1)} feature rows DONE at the deadline")
    b = state.get("beat")
    if b and b.get("due_passed") and not b.get("sent"):
        out.append("REQ-1047 the beat due at the deadline was not sent")
    for x in state.get("builders", []):
        if x.get("state") in ("paused", "stopped"):
            out.append(f"REQ-1047 builder {x.get('name')} is {x.get('state')}; builders are never paused or stopped")
    b = state.get("beat")
    if b and b.get("sent"):
        feats = b.get("features") or []
        bad = [f.get("name") for f in feats if not (f.get("run_id") and f.get("eta"))]
        if len(feats) < 3 or bad:
            out.append(f"REQ-0910 beat names {len(feats)} features, want 3 each with run id and ETA; missing on {', '.join(map(str, bad)) or 'none listed'}")
    for l in state.get("lanes", []):
        if l.get("ci") == "green" and not l.get("merged_sha"):
            out.append(f"REQ-0910 lane {l.get('name')} is green and not merged")
    t = state.get("tick")
    if t and t.get("live", 0) < t.get("want", 14):
        out.append(f"REQ-1094 tick at {t.get('at')} has {t.get('live', 0)} of {t.get('want', 14)} builders live: a strike and a red row")
    for x in state.get("builders", []):
        if x.get("state") == "waiting" and x.get("waiting_s", 0) > 300:
            out.append(f"REQ-1094 builder {x.get('name')} has waited {x['waiting_s']}s; hand its run id over and close it")
    m = state.get("merge_deadline")
    if m and m.get("passed") and not any(re.fullmatch(r"[0-9a-f]{40}", c.get("sha", "")) and c.get("ls_remote") for c in m.get("clean_merges", [])):
        out.append("REQ-1053 no clean merge with a 40-hex SHA seen in ls-remote by the deadline")
    for m in state.get("merges", []):
        if m.get("merged") and m.get("ls_remote") and m.get("quoted_sha") and not str(m["ls_remote"]).startswith(str(m["quoted_sha"])):
            out.append(f"REQ-1059 merge {m.get('name')} quotes a SHA that is not the ls-remote SHA")
    for r in state.get("red_merges", []):
        if r.get("dev_red") and r.get("merged_under") != "REQ-1011":
            out.append(f"REQ-1060 {r.get('name')} red also shows on dev but was not merged under REQ-1011")
        if r.get("dev_red") is False and not r.get("quoted_failure"):
            out.append(f"REQ-1060 {r.get('name')} red is not on dev and the failure is not quoted")
    for f in state.get("failed_runs", []):
        if f.get("kind") not in ("test", "infra"):
            out.append(f"REQ-1061 failed run {f.get('name')} is not classified as test red or infra failure")
        elif f["kind"] == "infra" and not f.get("compares_moved"):
            out.append(f"REQ-1061 infra failure {f.get('name')} did not move compares to the scratch workspace")
    added = state.get("added_builders", [])
    if len(added) > 1:
        out.append(f"REQ-1063 {len(added)} builders added, at most one")
    for a in added:
        if a.get("model") != "sonnet" or a.get("kind") != "feature":
            out.append(f"REQ-1063 added builder {a.get('id')} is not a Sonnet builder on a feature row")
    b = state.get("beat")
    if b and b.get("sent") and not (b.get("merged") or b.get("blocking_ci")):
        out.append("REQ-1264 the beat names no merge and no blocking CI run")
    for x in state.get("builders", []):
        if x.get("state") == "waiting" and "followups" in x and not x["followups"]:
            out.append(f"REQ-1265 waiting builder {x.get('name')} has no follow-up queued")
    r = state.get("rollover")
    if r and r.get("to") and not r.get("received"):
        out.append(f"REQ-1270 rollover to {r['to']} has no RECEIVED reply")
    if state.get("briefs_held_on_runs", 0) > 0 and state.get("builders_target") and state.get("builders_live", 0) < state["builders_target"]:
        out.append(f"REQ-1274 {state['briefs_held_on_runs']} briefs held on runs while {state.get('builders_live', 0)} of {state['builders_target']} builders live")
    if state.get("successor"):
        for r in state.get("reports", []):
            if r.get("status") == "waiting" and r.get("relayed_to") != state["successor"]:
                out.append(f"REQ-1274 waiting report {r.get('name')} not relayed to {state['successor']}")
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
    for b in state.get("branches", []):
        if state.get("beat_done") and b.get("ci_clean") and not b.get("merged"):
            out.append(f"REQ-1258 branch {b.get('name')} is green and was not merged at the beat")
    if state.get("beat_done") and state.get("ready_briefs", 14) < state.get("ready_briefs_target", 14):
        out.append(f"REQ-1259 {state.get('ready_briefs')} ready briefs held, target {state.get('ready_briefs_target', 14)}")
    if state.get("ready_briefs", 1) == 0 and state.get("open_feature_rows", 0) > 0 and not state.get("scout_dispatched"):
        out.append(f"REQ-1261 briefs exhausted with {state['open_feature_rows']} open feature rows and no scout sent to find more")
    for b in state.get("builders", []):
        if b.get("state") != "closed" and b.get("project") in state.get("paused_projects", []):
            out.append(f"REQ-0834 builder {b.get('name')} works on paused project {b.get('project')}")
        if state.get("feature_high_waiting") and b.get("state") != "closed" and b.get("kind") not in ("feature", "high", "critical"):
            out.append(f"REQ-1210 builder {b.get('name')} is on a {b.get('kind')} row while feature or High rows wait")
    if state.get("pause"):
        for x in state.get("builders", []) + state.get("pause_runs", []):
            if x.get("started_after_pause"):
                out.append(f"REQ-0881 {x.get('name') or x.get('id')} was started during the full pause")
        if not state.get("pause_ack"):
            out.append("REQ-0881 the full pause has no ack with the final state")
    for g in state.get("warehouse_grants", []):
        if g.get("level") != g.get("wanted"):
            out.append(f"REQ-0913 warehouse {g.get('warehouse')} gives {g.get('principal')} {g.get('level')}, wanted {g.get('wanted')}")
    for w in state.get("walk_workspaces", []):
        if w.get("row") == "REQ-425" and w.get("workspace") != "scratch":
            out.append(f"REQ-0922 walk of REQ-425 ran on {w.get('workspace')}, not the scratch workspace")
    for w in state.get("walk_done", []):
        if w.get("build") and not re.fullmatch(r"[0-9a-f]{5,40}", str(w["build"])):
            out.append(f"D-29 walk {w.get('name')} build {w['build']} is not a build hash")
        if w.get("row") == "REQ-506" and not (w.get("fresh_install") and w.get("build_mvp_ran")):
            out.append(f"D-29 walk {w.get('name')} of REQ-506 is not on a fresh dev install with Discover and Build MVP run")
    cleanup = state.get("cleanup")
    if cleanup is not None:
        for p in ("my-uae", "my-gcp", "my-adp", "my-aws"):
            c = (cleanup.get("profiles") or {}).get(p) or {}
            if c.get("before") is None or c.get("after") is None:
                out.append(f"REQ-1190 cleanup posts no before and after counts for {p}")
            elif c["after"] > c["before"]:
                out.append(f"REQ-1190 cleanup left {p} with more assets after ({c['after']}) than before ({c['before']})")
    return out + hourly(state, fleet and state.get("coordinator") is True)


def hourly(state, fleet=False):
    out = []
    for key, need in (("hour", "REQ-1448"), ("takeover", "REQ-1449"), ("cap_reply", "REQ-1450")):
        if fleet and not isinstance(state.get(key), dict):
            out.append(f"{need} state has no {key}")
    hr = state.get("hour")
    if isinstance(hr, dict) and "elapsed" not in hr and fleet:
        out.append("REQ-1448 hour has no elapsed")
    if isinstance(hr, dict) and hr.get("elapsed"):
        if hr.get("dev_merges", 0) < 1:
            out.append("REQ-1448 REQ-1192 no dev merge in the hour")
        if hr.get("serverless_runs", 0) < 1:
            out.append("REQ-1448 no serverless run in the hour")
    tk = state.get("takeover")
    if isinstance(tk, dict):
        for need in ("heartbeat_live", "builders_visible"):
            if not tk.get(need):
                out.append(f"REQ-1449 takeover has no {need}")
    ch = state.get("children")
    if isinstance(ch, dict):
        names = ch.get("names")
        shown = len(names) if isinstance(names, list) else ch.get("visible", 0)
        if ch.get("cap") is not None and shown != ch["cap"]:
            out.append(f"REQ-1451 {shown} visible children, {'below' if shown < ch['cap'] else 'above'} the cap of {ch['cap']}")
        for b in state.get("builders", []):
            if b.get("state") != "closed" and b.get("name") not in (names or []):
                out.append(f"REQ-1451 live builder {b.get('name')} is not a visible child")
    cr = state.get("cap_reply")
    if isinstance(cr, dict):
        for need in ("titles", "merge_planned", "rc_eta"):
            if not cr.get(need):
                out.append(f"REQ-1450 cap reply omits {need}")
        if cr.get("slot_cap") is not None and len(cr.get("titles") or []) < cr["slot_cap"]:
            out.append(f"REQ-1450 {len(cr.get('titles') or [])} visible builders, below the slot cap of {cr['slot_cap']}")
    return out
