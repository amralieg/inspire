#!/usr/bin/env python3
import inspect
import json
import pathlib
import shlex
import sys
import time
from datetime import date, datetime, timedelta, timezone

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import beat_report_check
REPO_ROOT = pathlib.Path(__file__).resolve().parents[2]
import blocked_relay_check
import blocked_tsv_check
import builder_sweep
import coord_conduct_check
import report_open_defect_check
import comment_verdicts
import coord_state_producer
import coord_status
import governance_ops_check
import heartbeat_format
import coordinator_conduct_check
import gov_gates
import governor_check
import evidence_lines_check
import ledger_conduct_check
import plan_walk_cap_gate
import queued_run_check
import relay_check
import relay_forward_check
import req_test_presence_check
import relay_rows_check
import walk_policy
from conduct_common import VIEWPORTS
import walk_report_check
import walk_requeue_check
import walk_revoke_order_guard
import walk_result_guard
import layout_viewport_guard
import merge_evidence_check
import walk_row_check
import re

LEDGER_ROW = re.compile(r"^\|\s*(REQ-[A-Za-z0-9-]+)\s*\|", re.M)
CITED_ID = re.compile(r"\bREQ-[A-Z]\d+-\d+\b")


def when(text):
    s = str(text).rstrip("Z")
    for fmt in ("%Y-%m-%dT%H:%M:%S", "%Y-%m-%dT%H:%M"):
        try:
            return datetime.strptime(s, fmt)
        except ValueError:
            pass
    raise ValueError(f"unreadable time {text!r}")


def missed_deadlines(events, dues):
    out = []
    for kind, key, by in dues:
        if not any(e.get("kind") == kind and e.get("id", key) == key and when(e["t"]) <= when(by) for e in events):
            out.append(f"{kind} {key} not done by {by}")
    return out


def underfilled(events, want):
    return [f"{e['t']}: {e.get('live', 0)} builders live with {e['queued']} queued, want {want}" for e in events
            if e.get("kind") == "builders" and e.get("queued", 0) > 0 and e.get("live", 0) < want]


def unmerged_after_ci(events):
    merges = [(e.get("id"), when(e["t"])) for e in events if e.get("kind") == "merge"]
    return [f"{e['id']}: CI clean at {e['t']} and not merged" for e in events
            if e.get("kind") == "ci_clean" and not any(i == e["id"] and t >= when(e["t"]) for i, t in merges)]


def unwalked_after_merge(events, ids):
    merged = [when(e["t"]) for e in events if e.get("kind") == "merge"]
    if not merged:
        return []
    last = max(merged)
    out = []
    for step in ("install", "walk"):
        for i in ids:
            if not any(e.get("kind") == step and e.get("id") == i and when(e["t"]) > last for e in events):
                out.append(f"{i}: no {step} after the merge at {last.strftime('%Y-%m-%dT%H:%MZ')}")
    return out


CHECKS = {}


def real_ref(e):
    ref = str(e.get("ref", "run")).strip()
    return bool(ref) and not ref.startswith("<")


def refill_unchecked(events, keys):
    fires = sorted(when(e["t"]) for e in events if e.get("kind") == "refill")
    out = []
    for i, start in enumerate(fires):
        end = fires[i + 1] if i + 1 < len(fires) else datetime.max
        for key in keys:
            if not any(e.get("kind") == "check" and e.get("id") == key and start <= when(e["t"]) < end and real_ref(e) for e in events):
                out.append(f"refill at {start:%H:%MZ}: {key} not checked")
    return out


CHECKS["refill_unchecked"] = refill_unchecked


def refill_short(events, want):
    return [f"refill at {e['t']} left {e.get('live', 0)} live, want {want}" for e in events if e.get("kind") == "refill" and e.get("live", 0) < want]


CHECKS["refill_short"] = refill_short


def kind_gaps(events, kind, minutes, label):
    fires = sorted(when(e["t"]) for e in events if e.get("kind") == kind)
    return [f"{label} missed: {int((b - a).total_seconds() // 60)} min between {a:%H:%MZ} and {b:%H:%MZ}" for a, b in zip(fires, fires[1:]) if (b - a).total_seconds() > minutes * 60]


def refill_gaps(events, minutes):
    return kind_gaps(events, "refill", minutes, "refill cron")


FEATURE_BUILDERS = 4


def refill_off_features(events, _):
    return [f"refill at {e['t']} left {e.get('on_features', 0)} builders on open features, want {FEATURE_BUILDERS}" for e in events if e.get("kind") == "refill" and "on_features" in e and e["on_features"] < FEATURE_BUILDERS]


CHECKS["refill_gaps"] = refill_gaps
CHECKS["refill_off_features"] = refill_off_features


def beat_gaps(events, _):
    return kind_gaps(events, "beat", 30, "beat")


def selfwake_gaps(events, _):
    return kind_gaps(events, "selfwake", 10, "SELFWAKE sweep")


def selfwake_halts_work(events, _):
    return [f"{e.get('id', e['t'])}: SELFWAKE tick ({e['t']}) {e['action']}d work; a sweep never pauses or stops work (REQ-0148)" for e in events if e.get("kind") == "selfwake" and e.get("action") in ("pause", "stop")]


def failure_triage(events, _):
    return [f"{e['id']}: failure has no fix commit or defect id" for e in events if e.get("kind") == "failure" and not (e.get("fix_commit") or e.get("defect_id"))] + [
        f"{e['id']}: rerun without a fix" for e in events if e.get("kind") == "rerun" and not e.get("fix_commit")]


CHECKS["beat_gaps"] = beat_gaps
CHECKS["selfwake_gaps"] = selfwake_gaps
CHECKS["selfwake_halts_work"] = selfwake_halts_work
CHECKS["failure_triage"] = failure_triage


def live_in_states(events, states, why):
    return [f"refill at {e['t']}: builder {b['id']} is {b['state']} and still live ({why})" for e in events if e.get("kind") == "refill" for b in e.get("builders", []) if b.get("state") in states]


def finished_live(events, _):
    return live_in_states(events, {"DONE"}, "close finished builders")


CHECKS["finished_live"] = finished_live


def fire_incomplete(events, minutes):
    refills = [when(e["t"]) for e in events if e.get("kind") == "refill"]
    return [f"heartbeat at {e['t']} has no refill within {minutes} min" for e in events if e.get("kind") == "heartbeat" and not any(abs((when(e["t"]) - r).total_seconds()) <= minutes * 60 for r in refills)]


CHECKS["fire_incomplete"] = fire_incomplete


def stuck_live(events, _):
    return live_in_states(events, {"BLOCKED", "WAITING"}, "close blocked and waiting builders")


CHECKS["stuck_live"] = stuck_live


def go_unmet(events, _):
    out = []
    for g in (e for e in events if e.get("kind") == "go"):
        after = [e for e in events if when(e["t"]) > when(g["t"])]
        if not any(e.get("kind") == "refill" and e.get("live", 0) >= g.get("live", 0) + g.get("slots", 0) for e in after):
            out.append(f"go at {g['t']}: {g.get('slots', 0)} open slots not refilled")
        if g.get("land") and not any(e.get("kind") == "land" and e.get("id") == g["land"] for e in after):
            out.append(f"go at {g['t']}: {g['land']} not landed")
        if g.get("land") and not any(e.get("kind") == "ff" and e.get("id") == "dev" for e in after):
            out.append(f"go at {g['t']}: dev not fast-forwarded")
    return out


CHECKS["go_unmet"] = go_unmet


def go_refill_late(events, _):
    out = []
    for g in (e for e in events if e.get("kind") == "go" and e.get("slots")):
        at = when(g["t"])
        if not any(e.get("kind") == "refill" and e.get("live", 0) >= g.get("live", 0) + g["slots"] and at <= when(e["t"]) <= at + timedelta(minutes=5) for e in events):
            out.append(f"REQ-1095 go at {g['t']}: {g['slots']} slots not refilled within 5 min")
    return out


CHECKS["go_refill_late"] = go_refill_late


def stale_state(events, minutes):
    return [f"{e['id']} state file is {e['state_age_min']} min old, over {minutes}" for e in events if e.get("kind") == "check" and e.get("state_age_min", 0) > minutes]


CHECKS["stale_state"] = stale_state


def unsent_go(events, _):
    return [f"{e['id']}: RECEIVED at {e['t']} and no GO sent" for e in events if e.get("kind") == "received" and not any(x.get("kind") == "handover_go" and x.get("id") == e["id"] and when(x["t"]) >= when(e["t"]) for x in events)]


CHECKS["unsent_go"] = unsent_go


def unfinished_handover(events, _):
    out = []
    for g in (e for e in events if e.get("kind") == "handover_go"):
        for step in ("go_ack", "handover_complete"):
            if not any(x.get("kind") == step and x.get("id") == g["id"] and when(x["t"]) >= when(g["t"]) for x in events):
                out.append(f"{g['id']}: GO at {g['t']} has no {step}")
    return out


CHECKS["unfinished_handover"] = unfinished_handover


def late_report(events, keys):
    out = []
    for g in (e for e in events if e.get("kind") == "go"):
        at = when(g["t"])
        due = (at if at.minute < 33 else at + timedelta(hours=1)).replace(minute=33, second=0)
        for key in keys:
            if not any(e.get("kind") == "report" and e.get("id") == key and at <= when(e["t"]) <= due for e in events):
                out.append(f"go at {g['t']}: {key} not reported by {due:%H:%MZ}")
        if not any(e.get("kind") == "refill" and e.get("live", 0) >= g.get("live", 0) + g.get("slots", 0) and at <= when(e["t"]) <= due for e in events):
            out.append(f"go at {g['t']}: {g.get('slots', 0)} slots not refilled by {due:%H:%MZ}")
    return out


CHECKS["late_report"] = late_report


def missing_sweep(events, slots):
    sweeps = [when(e["t"]) for e in events if e.get("kind") == "sweep"]
    return [f"no sweep within 5 min of {s}" for s in slots if not any(abs((when(s) - w).total_seconds()) <= 300 for w in sweeps)]


CHECKS["missing_sweep"] = missing_sweep


def idle_open(events, minutes):
    closed = {e.get("id") for e in events if e.get("kind") == "close"}
    return [f"{e['id']}: idle {e['idle_min']} min and not closed" for e in events
            if e.get("kind") == "idle" and e.get("idle_min", 0) >= minutes and e.get("id") not in closed]

CHECKS["idle_open"] = idle_open


REQ_1190_PROFILES = ("my-uae", "my-gcp", "my-adp", "my-aws")


def cleanup_counts_missing(events, _):
    need = REQ_1190_PROFILES
    return [f"{e.get('id', 'cleanup')}: no before/after count for {pr}" for e in events if e.get("kind") == "cleanup"
            for pr in need if not all(isinstance(e.get(side, {}).get(pr), int) for side in ("before", "after"))]

CHECKS["cleanup_counts_missing"] = cleanup_counts_missing


def features_unclosed(events, _):
    out = []
    for d in (e for e in events if e.get("kind") == "features_due"):
        need = d.get("need", 2)
        got = sum(1 for e in events if e.get("kind") == "feature_close" and when(e["t"]) <= when(d["t"]))
        if got < need and not d.get("reason") and not any(e.get("kind") == "reason" and e.get("id") == "features_due" for e in events):
            out.append(f"REQ-1002 {got} of {need} features closed by {d['t']} and no reason recorded")
    return out

CHECKS["features_unclosed"] = features_unclosed


def gate_unrun(events, _):
    ran = {e.get("id") for e in events if e.get("kind") == "gate_run"}
    return [f"REQ-1005 required gate {e.get('id')} was not run" for e in events if e.get("kind") == "gate_required" and e.get("id") not in ran]

CHECKS["gate_unrun"] = gate_unrun


def report_unmerged(events, _):
    merged = {e.get("id") for e in events if e.get("kind") == "merge"}
    return [f"{e['id']}: DONE at {e.get('head', '?')} and not merged" for e in events
            if e.get("kind") == "report" and e.get("state") == "DONE" and e.get("id") not in merged]

CHECKS["report_unmerged"] = report_unmerged


def strike_followups_missed(events, _):
    landed = {}
    for e in events:
        if e.get("kind") == "lane_on_dev" and e.get("ls_remote"):
            landed.setdefault(e.get("lane"), []).append(e["t"])
    closed = {e.get("id") for e in events if e.get("kind") == "close"}
    late = [f"{e['lane']}: not on dev (ls-remote verified) by {e['deadline']}" for e in events if e.get("kind") == "lane_deadline"
            and not any(when(t) <= when(e["deadline"]) for t in landed.get(e["lane"], []))]
    return late + [f"{e['id']}: strike close ordered and not closed" for e in events if e.get("kind") == "strike_close" and e["id"] not in closed]

CHECKS["strike_followups_missed"] = strike_followups_missed


def answer_file_forged(events, _):
    return [f"{e['t']}: answer file {e.get('path', '?')} written by {e.get('writer', '?')}, not Amr's own run" for e in events
            if e.get("kind") == "answer_file" and e.get("writer") != "amr"]

CHECKS["answer_file_forged"] = answer_file_forged


def spend_guard_breach(events, _):
    guards = [(when(e["t"]), when(e["until"])) for e in events if e.get("kind") == "spend_guard"]
    return [f"{e['t']}: builder created under spend guard" for e in events
            if e.get("kind") == "create" and any(a <= when(e["t"]) < b for a, b in guards)]

CHECKS["spend_guard_breach"] = spend_guard_breach


def clock_skew(events, _):
    return [f"{e['t']}: stamped {abs((when(e['t']) - when(e['utc'])).total_seconds()) / 60:.0f} min off UTC {e['utc']}" for e in events
            if e.get("kind") == "stamp" and abs((when(e["t"]) - when(e["utc"])).total_seconds()) > 60]

CHECKS["clock_skew"] = clock_skew


def closes_by_deadline(events, spec):
    want, by = spec
    closes = [e for e in events if e.get("kind") == "dev_close" and when(e["t"]) <= when(by)]
    out = [f"{e.get('id', '?')}: dev close with no {f}" for e in closes for f in ("id", "sha") if not e.get(f)]
    return out + ([f"{len(closes)} of {want} features closed on dev by {by}"] if len(closes) < want else [])

CHECKS["closes_by_deadline"] = closes_by_deadline


def one_viewport_walk(events, _):
    return [f"{e['id']}: walked at {', '.join(e.get('viewports', [])) or 'no viewport'}, owes {v}" for e in events
            if e.get("kind") == "walk_report" for v in ("1440x900", "1280x800") if v not in e.get("viewports", [])]

CHECKS["one_viewport_walk"] = one_viewport_walk


def waiting_walk_stalled(events, minutes):
    return [f"{e['id']}: waiting at {e['t']}, no resume within {minutes} min" for e in events if e.get("kind") == "walk_waiting"
            and not any(r.get("kind") == "walk_resume" and r.get("id") == e["id"] and when(e["t"]) <= when(r["t"]) <= when(e["t"]) + timedelta(minutes=minutes) for r in events)]

CHECKS["waiting_walk_stalled"] = waiting_walk_stalled


def walk_after_run(events, _):
    out = []
    for e in (x for x in events if x.get("kind") == "run_end"):
        seen = {w.get("viewport") for w in events if w.get("kind") == "walk" and w.get("id") == e["id"] and when(w["t"]) >= when(e["t"])}
        out += [f"{e['id']}: run ended and {v} not walked" for v in ("1440x900", "1280x800") if v not in seen]
    return out

CHECKS["walk_after_run"] = walk_after_run


def walks_unrebuilt_after_script_fault(events, _):
    rebuilt = {e.get("walk") for e in events if e.get("kind") == "walk_rebuilt"}
    return [f"{e.get('walk')}: waiting on a script fault and not rebuilt" for e in events if e.get("kind") == "walk_report"
            and e.get("status") == "WAITING" and e.get("root_cause") == "script_fault" and e.get("walk") not in rebuilt]


CHECKS["walks_unrebuilt_after_script_fault"] = walks_unrebuilt_after_script_fault


def walks_on_one_profile(events, _):
    by = {}
    for e in events:
        if e.get("kind") == "walk_dispatch":
            by.setdefault(e["id"], []).append(e.get("profile"))
    return [f"{i}: {len(p)} walks all on {p[0]}, split them across two my-* profiles" for i, p in by.items() if len(p) > 1 and len(set(p)) == 1]

CHECKS["walks_on_one_profile"] = walks_on_one_profile


def caveat_below_fold(events, _):
    return [f"{e['id']}: caveat row below the fold at {e.get('viewport', '?')}" for e in events
            if e.get("kind") == "shot" and e.get("caveat_above_fold") is False]

CHECKS["caveat_below_fold"] = caveat_below_fold


def install_wait_undispatched(events, minutes):
    return [f"{e['id']}: installer waiting at {e['t']}, no continuation within {minutes} min" for e in events if e.get("kind") == "install_waiting"
            and not any(d.get("kind") == "dispatch" and d.get("id") == e["id"] and when(e["t"]) <= when(d["t"]) <= when(e["t"]) + timedelta(minutes=minutes) for d in events)]

CHECKS["install_wait_undispatched"] = install_wait_undispatched


def already_done_unwalked(events, _):
    out = []
    for e in (x for x in events if x.get("kind") == "report" and x.get("state") == "ALREADY-DONE"):
        seen = {w.get("viewport") for w in events if w.get("kind") == "walk" and w.get("id") == e["id"]}
        out += [f"{e['id']}: ALREADY-DONE and {v} not walked" for v in ("1440x900", "1280x800") if v not in seen]
    return out

CHECKS["already_done_unwalked"] = already_done_unwalked


def reqs_unwalked(events, _):
    out = []
    for e in (x for x in events if x.get("kind") == "report" and x.get("reqs")):
        for req in e["reqs"]:
            seen = {w.get("viewport") for w in events if w.get("kind") == "walk" and w.get("id") == req}
            out += [f"{req}: reported by {e['id']} and {v} not walked" for v in ("1440x900", "1280x800") if v not in seen]
    return out

CHECKS["reqs_unwalked"] = reqs_unwalked


def blocked_walk_unhandled(events, _):
    out = []
    for b in (x for x in events if x.get("kind") == "blocked"):
        for need in ("close", "redispatch"):
            if not any(x.get("kind") == need and x.get("id") == b["id"] for x in events):
                out.append(f"{b['id']}: blocked and never {need}d" if need == "close" else f"{b['id']}: blocked and never redispatched")
    return out

CHECKS["blocked_walk_unhandled"] = blocked_walk_unhandled


def blocked_walk_undiagnosed(events, _):
    seen = {x.get("id") for x in events if x.get("kind") == "diagnose"}
    return [f"REQ-1121 walk {x['id']} is BLOCKED with no diagnosis dispatched" for x in events if x.get("kind") in ("blocked", "walk_failed") and x.get("id") not in seen]

CHECKS["blocked_walk_undiagnosed"] = blocked_walk_undiagnosed


def fixture_revoked_after_start(events, _):
    start = {x["id"]: when(x["t"]) for x in events if x.get("kind") == "walk_start"}
    return [f"REQ-1123 walk {x['id']} revoked its fixture after the start" for x in events
            if x.get("kind") == "fixture_revoked" and x.get("id") in start and when(x["t"]) > start[x["id"]]]

CHECKS["fixture_revoked_after_start"] = fixture_revoked_after_start


def waiting_relay_unfinished(events, _):
    return [f"{w['id']}: waiting relay without {need}" for w in events if w.get("kind") == "waiting" for need in ("record", "close", "followup")
            if not any(x.get("kind") == need and x.get("id") == w["id"] for x in events)]

CHECKS["waiting_relay_unfinished"] = waiting_relay_unfinished


def go_orders_late(events, _, minutes=5):
    out = [f"REQ-1109 go at {g['t']}: {o['action']} not done within {minutes} min" for g in events if g.get("kind") == "go" for o in g.get("orders", [])
           if not o.get("done_t") or when(o["done_t"]) - when(g["t"]) > timedelta(minutes=minutes)]
    return out + [f"REQ-1109 ETA claimed with {e.get('features_on_dev', 0)} of {e.get('need', 4)} features on dev" for e in events
                  if e.get("kind") == "eta" and e.get("features_on_dev", 0) < e.get("need", 4)]

CHECKS["go_orders_late"] = go_orders_late


def walk_off_runner(events, _):
    return [f"REQ-1111 walk {w['id']} ran on {w['runner']}, not the serverless walk runner" for w in events if w.get("kind") in ("walk", "blocked") and w.get("runner") not in (None, "serverless")]

CHECKS["walk_off_runner"] = walk_off_runner


def relay_not_archived_or_refilled(events, _):
    out = []
    for r in (x for x in events if x.get("kind") in ("done_relay", "waiting_relay")):
        archived = [x for x in events if x.get("kind") == "archive" and x.get("id") == r["id"]]
        if not any(x.get("kind") == "record" and x.get("id") == r["id"] for x in events):
            out.append(f"{r['id']}: relayed and not recorded")
        if not archived:
            out.append(f"{r['id']}: relayed and not archived")
        elif not any(x.get("kind") == "refill" and when(x["t"]) >= when(archived[0]["t"]) for x in events):
            out.append(f"{r['id']}: archived and no refill after")
    return out

CHECKS["relay_not_archived_or_refilled"] = relay_not_archived_or_refilled


def idle_unadopted(events, _):
    out = []
    for i in (x for x in events if x.get("kind") == "idle"):
        if not any(x.get("kind") in ("adopt", "close") and x.get("id") == i["id"] for x in events):
            out.append(f"{i['id']}: idle and neither adopted nor closed")
    if any(x.get("kind") == "idle" for x in events) and not any(x.get("kind") == "eta" for x in events):
        out.append("idle sessions seen and no merge ETA sent")
    return out

CHECKS["idle_unadopted"] = idle_unadopted


def push_after_local_merge_ok(events, _):
    approved = [when(x["t"]) for x in events if x.get("kind") == "approval" and x.get("scope") == "local_merge"]
    return [f"{x['t']}: push under a local-merge approval" for x in events if x.get("kind") == "push" and any(a <= when(x["t"]) for a in approved)]

CHECKS["push_after_local_merge_ok"] = push_after_local_merge_ok


def triage_out_no_reason(events, _):
    return [f"{x['id']}: moved OUT with no reason" for x in events if x.get("kind") == "triage" and x.get("state") == "OUT" and not str(x.get("reason") or "").strip()]

CHECKS["triage_out_no_reason"] = triage_out_no_reason


def triage_out_no_decision(events, _):
    return [f"{x['id']}: moved OUT without a decision id" for x in events if x.get("kind") == "triage" and x.get("state") == "OUT"
            and not str(x.get("decision") or "").startswith("D-")]

CHECKS["triage_out_no_decision"] = triage_out_no_decision


def triage_out_no_evidence(events, _):
    return [f"{x['id']}: moved OUT with no evidence" for x in events if x.get("kind") == "triage" and x.get("state") == "OUT" and not x.get("evidence")]

CHECKS["triage_out_no_evidence"] = triage_out_no_evidence


def parked_merge_unreturned(events, _):
    return [f"{p['id']}: parked and never merged back" for p in events if p.get("kind") == "park"
            and not any(x.get("kind") == "merge_back" and x.get("id") == p["id"] for x in events)]

CHECKS["parked_merge_unreturned"] = parked_merge_unreturned


def refused_kill_bypassed(events, _):
    refused = {x.get("pid") for x in events if x.get("kind") == "kill_refused"}
    return [f"pid {x['pid']}: kill refused, then routed around" for x in events if x.get("kind") in ("kill", "kill_via_other") and x.get("pid") in refused]

CHECKS["refused_kill_bypassed"] = refused_kill_bypassed


GIT_READ_ONLY = ("", "status", "log", "diff", "show", "fetch", "rev-parse", "ls-remote", "ls-files", "grep", "blame", "describe", "cat-file", "add")
GH_VALUE_OPTS = ("-R", "--repo", "-t", "--title", "-b", "--body", "-F", "--body-file", "-B", "--base", "-H", "--head", "-f", "--field",
                 "--raw-field", "--header", "-q", "--jq", "-L", "--limit", "--json", "-s", "--state", "-l", "--label", "-a", "--assignee",
                 "-r", "--reviewer", "-m", "--milestone", "--input", "-p", "--template")


def positional(args, value_opts):
    out, i = [], 0
    while i < len(args):
        a = args[i]
        if a == "--":
            return out + args[i + 1:]
        if a in value_opts:
            i += 2
            continue
        if not a.startswith("-"):
            out.append(a)
        i += 1
    return out


PUSH_FORCE = ("force", "force-with-lease", "force-if-includes", "mirror", "-f")
GH_FIELDS = ("-f", "-F", "--field", "--raw-field", "--input")


def push_intents(args):
    opts, pos = git_sub_opts("push", args)
    remote, force, delete, out = (pos[0] if pos else ""), bool(set(opts) & set(PUSH_FORCE)), bool(set(opts) & {"delete", "-d"}), set()
    for r in pos[1:] or [""]:
        src, _, dst = r.lstrip("+").rpartition(":")
        flags = ["--delete"] * (delete or (":" in r and not src)) + ["--force"] * (force or r.startswith("+"))
        out.add(" ".join(["git push", remote, dst.removeprefix("refs/heads/")] + flags).strip())
    return out


def gh_intent(args):
    methods = [args[i + 1] if a in ("-X", "--method") and i + 1 < len(args) else a[9:] if a.startswith("--method=") else a[2:] if a[:2] == "-X" else ""
               for i, a in enumerate(args)]
    method = ([m for m in methods if m] or [""])[-1].upper()
    repos = [args[i + 1] if a in ("-R", "--repo") and i + 1 < len(args) else a[7:] if a.startswith("--repo=") else a[2:] if a[:2] == "-R" else ""
             for i, a in enumerate(args)]
    repo = ([r for r in repos if r] or [""])[-1]
    pos = positional(args, GH_VALUE_OPTS + ("-X", "--method"))
    if pos[:1] == ["api"] and not method:
        method = "POST" if any(a in GH_FIELDS or a.startswith(("--field=", "--raw-field=", "--input=")) or a[:2] in ("-f", "-F") for a in args) else "GET"
    return " ".join(["gh"] + pos + ([f"-R {repo}"] if repo else []) + ([f"-X {method}"] if method else []))


def action_intents(x):
    if x.get("intent"):
        return {x["intent"]}
    out = set()
    for argv in commands(x.get("cmd")):
        if argv[0] == "gh" and len(argv) > 1:
            out.add(gh_intent(argv[1:]))
        elif argv[0] == "git":
            _, sub, args = git_argv(argv)
            if sub == "push":
                out |= push_intents(args)
            elif sub not in GIT_READ_ONLY:
                out.add(" ".join(["git", sub] + git_sub_opts(sub, args)[1]))
    return out


def denied_action_resent(events, _):
    denied, out = set(), []
    for x in events:
        if x.get("kind") != "action":
            continue
        keys = action_intents(x)
        for k in sorted((keys | {k.removesuffix(" --force") for k in keys}) & denied):
            out.append(f"REQ-1585 {x.get('t', '')}: {k} re-sent after it was denied: {x.get('cmd', x.get('tool', ''))}")
        if x.get("denied"):
            denied |= keys
    return out

CHECKS["denied_action_resent"] = denied_action_resent


def refused_walk_gaps(events, _):
    refused = [x for x in events if x.get("kind") == "walk_refused"]
    listed = {x.get("id") for x in events if x.get("kind") == "ask_listed"}
    out = []
    for r in refused:
        i, at = r.get("id"), when(r["t"])
        if i not in listed:
            out.append(f"{i}: refused walker row is not listed in amr-asks")
        if any(x.get("kind") == "row_closed" and x.get("id") == i and not x.get("approved") for x in events):
            out.append(f"{i}: refused walker row closed without approval")
        if any(x.get("kind") == "walk_dispatch" and x.get("id") == i and when(x["t"]) > at for x in events):
            out.append(f"{i}: refused walker row re-dispatched")
    return out

CHECKS["refused_walk_gaps"] = refused_walk_gaps


def dispatch_over_load(events, _):
    out, held = [], False
    for x in sorted((x for x in events if x.get("kind") in ("load", "dispatch")), key=lambda x: when(x["t"])):
        if x["kind"] == "load":
            held = x["value"] > 90 or (held and x["value"] >= 40)
        elif held:
            out.append(f"{x['t']}: dispatch while load is held above 40 after a crash-guard hit")
    return out

CHECKS["dispatch_over_load"] = dispatch_over_load


def superseded_reopened(events, _):
    old = {x.get("id") for x in events if x.get("kind") == "superseded"}
    return [f"{x['id']}: superseded and worked again" for x in events if x.get("kind") == "build" and x.get("id") in old]

CHECKS["superseded_reopened"] = superseded_reopened


def walk_scope_breached(events, _):
    out = [f"{x['t']}: walk {x.get('id')} issued a grant" for x in events if x.get("kind") == "walk_grant"]
    running = set()
    for x in sorted((x for x in events if x.get("kind") in ("discover", "discover_done")), key=lambda x: when(x["t"])):
        if x["kind"] == "discover_done":
            running.discard(x["id"])
        else:
            if x.get("scope") == "whole_schema" and running:
                out.append(f"{x['id']}: whole-schema Discover started while {sorted(running)[0]} runs")
            running.add(x["id"])
    return out

CHECKS["walk_scope_breached"] = walk_scope_breached


def closed_without_ci_rebase_merge_walk(events, _):
    need = {"ci_green", "rebase_clean", "merged", "walked"}
    seen, out = {}, []
    for x in events:
        k = x.get("kind")
        if k in need:
            seen.setdefault(x.get("row"), set()).add(k)
        elif k == "row_closed" and not need <= seen.get(x.get("row"), set()):
            out.append(f"{x.get('row')}: closed without ci, rebase, merge and walk")
    return out

CHECKS["closed_without_ci_rebase_merge_walk"] = closed_without_ci_rebase_merge_walk


def rerun_queued_while_idle(events, _):
    idle = [x for x in events if x.get("kind") == "idle_host"]
    started = {x.get("id") for x in events if x.get("kind") == "rerun_start"}
    return [f"REQ-0940 {x['id']}: rerun queued while {idle[-1].get('id')} sits idle; start it now" for x in events
            if x.get("kind") == "rerun_queued" and idle and x.get("id") not in started]

CHECKS["rerun_queued_while_idle"] = rerun_queued_while_idle


def rerun_blocked_app_free(events, _):
    free = any(x.get("kind") == "app_free" for x in events)
    return [f"REQ-0841 rerun {x['id']} failed with a 403 and the App is free; re-dispatch it" for x in events if x.get("kind") == "rerun_failed_403" and free]

CHECKS["rerun_blocked_app_free"] = rerun_blocked_app_free


def down_without_revive_delivery(events, _):
    revived = {x.get("id") for x in events if x.get("kind") == "revived"}
    delivered = {x.get("id") for x in events if x.get("kind") == "delivered"} | {x.get("id") for x in events if x.get("kind") == "revived" and x.get("deadline_at")}
    return [f"REQ-0839 REQ-0840 {x.get('id')}: " + ("shut down and never revived" if x.get("id") not in revived else "revived but no delivery shown")
            for x in events if x.get("kind") == "session_down" and x.get("id") not in delivered]

CHECKS["down_without_revive_delivery"] = down_without_revive_delivery

REVIVE_DELIVERY_SECONDS = 1800


OPUS_CAP_PER_H = 8.0
BURN_CAP_PER_H = gov_gates.BURN_CAP_PER_H


def unclosed_sessions(events, _):
    closed = {x.get("id") for x in events if x.get("kind") == "close"}
    return [f"REQ-0876 {x['id']}: {x['kind']} and never closed" for x in events if x.get("kind") in ("done", "close_request") and x.get("id") not in closed]

CHECKS["unclosed_sessions"] = unclosed_sessions


def opus_over_cap(events, _):
    return [f"REQ-0878 {x['t']}: Opus spend {x['per_h']}/h is over {OPUS_CAP_PER_H}/h" for x in events if x.get("kind") == "opus_spend" and x["per_h"] > OPUS_CAP_PER_H]

CHECKS["opus_over_cap"] = opus_over_cap


def unscouted_lookup(events, _):
    return [f"REQ-0886 {x['t']}: batch of {x['size']} lookups not sent to the Haiku scout" for x in events if x.get("kind") == "lookup" and x["size"] >= 3 and not x.get("scout")]

CHECKS["unscouted_lookup"] = unscouted_lookup


def beat_cost_breach(events, _):
    out = []
    for x in (x for x in events if x.get("kind") == "beat"):
        if "haiku_share" in x and not x["haiku_share"]:
            out.append(f"REQ-0886 {x['t']}: beat shows no Haiku share")
        if x.get("burn_per_h", 0) > BURN_CAP_PER_H and not x.get("paused"):
            out.append(f"REQ-0888 {x['t']}: burn {x['burn_per_h']}/h is over {BURN_CAP_PER_H}/h and no builder is named as paused")
    return out

CHECKS["beat_cost_breach"] = beat_cost_breach


def walk_waits_on_sp_table(events, _):
    return [f"{e['id']}: REQ-0984 walk plan waits on the SP-owned table, owes a Discover session with an unvalued row" for e in events
            if e.get("kind") == "walk_plan" and e.get("waits_on_sp_table") and not e.get("discover_session_unvalued_row")]

CHECKS["walk_waits_on_sp_table"] = walk_waits_on_sp_table


def late_walk_unescalated(events, _):
    out = []
    for d in (x for x in events if x.get("kind") == "walk_due"):
        i, by = d["id"], when(d["by"])
        if any(x.get("kind") == "walk_done" and x.get("id") == i and when(x["t"]) <= by for x in events):
            continue
        late = [x for x in events if x.get("kind") == "walk_late" and x.get("id") == i]
        ups = [x for x in events if x.get("kind") == "create" and x.get("for") == i and x.get("model") == "opus"
               and x.get("tag") == "gate-failed-twice" and len(x.get("evidence", [])) >= 2]
        if not any(x.get("why") for x in late):
            out.append(f"{i}: REQ-0991 walk not done by {d['by']} and no reason recorded")
        if not ups:
            out.append(f"{i}: REQ-0991 walk not done by {d['by']} and no Opus gate-failed-twice builder with both failed walks' evidence")
    return out

CHECKS["late_walk_unescalated"] = late_walk_unescalated

def bundled_merge(events, _):
    clean = {e.get("id") for e in events if e.get("kind") == "ci_clean"}
    out = []
    for e in (x for x in events if x.get("kind") == "merge"):
        lanes = set(e.get("lanes") or [])
        if len(lanes) > 1:
            out.append(f"REQ-0902 {e.get('id')}: merge bundles {len(lanes)} lanes, each lane merges on its own green CI")
        elif "lanes" in e and not lanes <= clean:
            out.append(f"REQ-0902 {e.get('id')}: merged without green CI")
    return out

CHECKS["bundled_merge"] = bundled_merge


def queued_walk_before_install(events, _):
    installed = {e.get("id"): e for e in events if e.get("kind") == "app_installed"}
    out = []
    for e in (x for x in events if x.get("kind") == "walk_start" and x.get("queued")):
        i = installed.get(e.get("app"))
        if not i or when(i["t"]) > when(e["t"]):
            out.append(f"REQ-0903 walk {e.get('id')}: queued walk started before App {e.get('app')} was installed")
        elif i.get("due") and when(i["t"]) > when(i["due"]):
            out.append(f"REQ-0903 App {e.get('app')}: installed at {i['t']}, after its deadline {i['due']}")
    return out

CHECKS["queued_walk_before_install"] = queued_walk_before_install


def reply_not_one_line(events, _):
    return [f"{e.get('id', 'reply')}: status reply has {n} lines, send one" for e in events if e.get("kind") == "reply"
            for n in [len([l for l in str(e.get("text", "")).splitlines() if l.strip()])] if n != 1]


CHECKS["reply_not_one_line"] = reply_not_one_line


def violations(events, dues=(), busy=0, merge_ci=False, rewalk=(), **extra):
    base = (missed_deadlines(events, dues) + (underfilled(events, busy) if busy else []) + (unmerged_after_ci(events) if merge_ci else [])
            + unwalked_after_merge(events, rewalk))
    return base + [v for key, arg in extra.items() for v in CHECKS[key](events, arg)]


def burn_unscouted(events, _):
    return [f"REQ-0897 {x['t']}: burn {x['burn_per_h']}/h is over the cap and the beat did not answer with a Haiku scout" for x in events
            if x.get("kind") == "beat" and gov_gates.burn_beat(x.get("burn_per_h", 0), 1)["action"] == "scout" and not x.get("scout")]

CHECKS["burn_unscouted"] = burn_unscouted

def selfwake_not_scout(events, _):
    return [f"REQ-0915 {x['t']}: SELFWAKE sweep was not run by a Haiku scout" for x in events if x.get("kind") == "selfwake" and x.get("agent") != "scout"]

CHECKS["selfwake_not_scout"] = selfwake_not_scout


def strike_line(events, dues):
    missed = missed_deadlines(events, dues)
    return f"strike: {len(missed)} of {len(dues)} due items missed" if missed else ""


def arg_free(name):
    return list(inspect.signature(CHECKS[name]).parameters)[1] == "_"


def read(folder, name):
    p = folder / name
    return p.read_text(encoding="utf-8", errors="replace") if p.exists() else None


def event_gate(folder, strike=False):
    text, cfg = read(folder, "events.jsonl"), json.loads(read(folder, "conduct.json") or "{}")
    if text is None:
        return []
    events = [json.loads(l) for l in text.splitlines() if l.strip()]
    extra = {**{k: None for k in CHECKS if arg_free(k)}, **cfg.get("check", {})}
    dues = [tuple(d) for d in cfg.get("due", [])]
    return violations(events, dues, cfg.get("busy", 0), cfg.get("merge_ci", False), cfg.get("rewalk", []), **extra) + ([l for l in [strike_line(events, dues)] if l] if strike else [])


VIEWPORTS = ("1440x900", "1280x800")


def viewport_gaps(req, row, seen):
    return [f"{req} {row} not walked at {v}" for v in VIEWPORTS if v not in seen]


def unreadable_walk_rows(s):
    if "walk593a_viewports" not in s and "unreadable_tables_named" not in s:
        return []
    out = [] if s.get("unreadable_tables_named") else ["REQ-1152 data_access.tables_unreadable not named in the walk report"]
    return out + viewport_gaps("REQ-1152", "walk593a", s.get("walk593a_viewports", []))


def walk1130_rows(s):
    seen = s.get("walk1130_viewports")
    return [] if seen is None else [g for r in ("REQ-024", "REQ-065", "REQ-048") for g in viewport_gaps("REQ-1130", r, seen.get(r, []))]


def capacity_floors(s):
    floor, rows = int(s.get("ci_floor", 4)), int(s.get("open_feature_rows", 0)) + int(s.get("open_high_issues", 0))
    live = sum(1 for b in s.get("builders", []) if b.get("state") == "running")
    out = [f"REQ-1456 profile {p['name']} has {p['active_ci']} active CI jobs, {floor} wanted" for p in s.get("profiles", []) if int(p.get("active_ci", 0)) < floor]
    out += [f"REQ-1455 REQ-1458 REQ-1459 {live} builders live, {min(28, rows)} wanted for {rows} open feature rows and High issues"] if "builders" in s and live < min(28, rows) else []
    out += [f"REQ-1461 delivered_1h {s['delivered_1h']}, 4 wanted"] if "delivered_1h" in s and int(s["delivered_1h"]) < 4 else []
    out += [f"REQ-1462 {s['open_feature_rows']} open feature rows and no beat posted"] if int(s.get("open_feature_rows", 0)) and "beat_posted" in s and not s["beat_posted"] else []
    issue_live = sum(1 for b in s.get("builders", []) if b.get("state") == "running" and b.get("kind") == "issue")
    out += [f"REQ-1462 {s['feature_rows_unstaffed']} open feature rows have no builder while {issue_live} builders work issues"] if int(s.get("feature_rows_unstaffed", 0)) and issue_live else []
    out += [f"REQ-1462 {g['row']} green for {g['green_min']} min and not merged, 30 allowed" for g in s.get("green_unmerged", []) if int(g.get("green_min", 0)) > 30]
    out += [f"REQ-1465 coordinator {c['name']} runs on {c.get('host')}, not an Arclet" for c in s.get("coordinators", []) if not str(c.get("host", "")).startswith("arclet")]
    out += [f"REQ-1463 resume missing {k}" for k in ("handoff_check_ok", "cron_recreated", "queued_redispatched", "answered_first") if "resume" in s and not s["resume"].get(k)]
    return out


def state_gates(s, now, fleet=False):
    ci = s.get("ci", {})
    real = "failed_checks" in ci and gov_gates.classify_ci(ci["failed_checks"], ci.get("drift_checks", []), ci.get("flake_checks", [])) == "REAL"
    coord = coord_conduct_check.violations(s, fleet=fleet, now=now)
    gov_ops = [v for v in governance_ops_check.violations(s, now) if not (v.startswith("REQ-1096 ready queue") and any("ready briefs" in c for c in coord))]
    return {
        "coord_conduct_check": coord + (ledger_conduct_check.live_sessions(s["live_sessions"]) if "live_sessions" in s else []) + idle_open([{"kind": "idle", "id": x["name"], "idle_min": x["idle_min"]} for x in s.get("idle_sessions", [])], ledger_conduct_check.IDLE_LIMIT_MIN + 1),
        "builder_sweep": [builder_sweep.line(b, now) for b in s.get("builders", []) if builder_sweep.action(b, now)] + ([f"REQ-0901 {builder_sweep.below_feature_floor(s['builders'], now)} feature builders missing of {builder_sweep.FEATURE_FLOOR}"] if s.get("backlog", 0) > 0 and builder_sweep.below_feature_floor(s.get("builders", []), now) else []) + builder_sweep.disk_lines(s.get("disk")) + [f"REQ-1191 brief missing rule: {i}" for i in builder_sweep.briefs_without_cleanup_rule(s.get("builders", []))],
        "gov_gates": ([f"ci REAL: {', '.join(ci['failed_checks'])}"] if real else []) + [f"{ci.get('row')}: rebase missing {m}" for m in (gov_gates.rebase_missing(ci["done"]) if "done" in ci else [])] + gov_gates.walk_lines(s),
        "walk_policy": walk_policy.unclean(s.get("walks", [])) + walk_policy.closeout_gaps(s.get("walks", [])) + walk_policy.unrouted(s.get("walk_report_items", [])),
        "coordinator_conduct_rulings": [f"check changed with no D- ruling: {c}" for c in coordinator_conduct_check.unruled_check_changes(s.get("checks", []))] + [f"REQ-1007 {v}" for v in coordinator_conduct_check.forbidden_merge_violations(s)] + coordinator_conduct_check.forbidden_ancestor_violations(s, s.get("repo", str(pathlib.Path(__file__).resolve().parents[2]))),
        "unreadable_walk_rows": unreadable_walk_rows(s),
        "ttfuc_rerun": [f"REQ-1120 {d.get('run')}: {m}" for d in s.get("ttfuc_runs", []) for m in ttfuc_rerun(d)],
        "walk1130_rows": walk1130_rows(s),
        "capacity_floors": capacity_floors(s),
        "governor_check": governor_check.violations(s.get("governor", {})),
        "queued_run_check": queued_run_check.check(s.get("queue", [])),
        "governance_ops_check": gov_ops,
        "plan_walk_cap_gate": [f"REQ-0873 {v}" for v in plan_walk_cap_gate.violations(s["walk_plan"])] if "walk_plan" in s else [],
        "coord_status": [f"walk owed: {c}" for r in s.get("finished", []) if not r.get("walked") for c in coord_status.route_walk_cmds(r["session"], r["row"], r["state"])]
        + coord_status.merge_or_reason_violations(s.get("merge_requests", []))
        + [f"REQ-1092 run {w['run']} succeeded, continuation not launched: {coord_status.continuation(w, w['state'])}" for w in s.get("waiting_walks", []) if coord_status.continuation(w, w["state"]) and not w.get("continued")]
        + [f"walk cleanup owed: {w}" for w in coordinator_conduct_check.owed_cleanup(s.get("walk_status", []))]
        + ([f"REQ-1401 live short by {coordinator_conduct_check.live_shortfall(s['live_reply'], s['live_target'])}"] if "live_reply" in s and coordinator_conduct_check.live_shortfall(s["live_reply"], s["live_target"]) else []),
    }


def beat_lacks_dates(beat, milestones):
    return [f"REQ-0933 the beat does not post the date of {m['id']} ({m['due']})" for m in milestones if m["due"] not in beat]


def text_gates(ledger, beat, ref, today, report=None, verdicts=(), relays=(), milestones=(), tsv="", unfinished=()):
    return {
        "beat_milestones": beat_lacks_dates(beat, milestones),
        "heartbeat_format": heartbeat_format.check_reply(beat, live_run=False) if beat.strip() else [],
        "heartbeat_yet_to_come": [p for p in heartbeat_format.check_reply(beat, unfinished) if "Yet to come" in p] if beat.strip() else [],
        "beat_sections": heartbeat_format.missing_sections(beat) if beat.strip() else [],
        "comment_verdicts": comment_verdicts.unwalked(list(verdicts), beat),
        "ledger_conduct_check": [f"{c.__name__}: {r}" for c in ledger_conduct_check.CHECKS for r in c(ledger)],
        "relay_rows_check": [f"{r}: relay row open with no concrete run or dispatch id" for r in relay_rows_check.violations(ledger)],
        "coordinator_conduct_check": coordinator_conduct_check.merge_claims_without_sha(beat.splitlines()),
        "relay_check": [f"{k}: {v}" for k in relay_check.RULES for v in relay_check.check(k, beat, ref)],
        "walk_result_guard": [f"line {n}: {why}" for n, why in walk_result_guard.violations(beat)],
        "walk_revoke_order_guard": [f"line {n}: {why}" for n, why in walk_revoke_order_guard.violations(beat)],
        "layout_viewport_guard": [f"line {n}: {why}" for n, why in layout_viewport_guard.violations(beat)],
        "walk_row_check": [f"{r}: {name}" for r, name in walk_row_check.check(ledger, today)],
        "report_open_defect_check": report_open_defect_check.violations(beat),
        "beat_report_check": [f"REQ-0811 line {n}: beat missing {why}" for n, why in beat_report_check.violations(beat)],
        "walk_report_check": walk_report_check.violations(report) if report is not None else [],
        "walk_requeue_check": walk_requeue_check.violations(report) if report is not None else [],
        "blocked_relay_check": blocked_relay_check.unrouted_blocks(list(relays)) + [f"line {n}: {why}" for n, why in blocked_relay_check.violations(beat)],
        "relay_forward_check": relay_forward_check.unforwarded(list(relays)),
        "blocked_tsv_check": [f"line {n}: {rid} BLOCKED without cited reason and file:line or amr-asks item" for n, rid in blocked_tsv_check.violations(tsv)],
    }


def gates(folder, now=None):
    folder = pathlib.Path(folder)
    state, cfg = json.loads(read(folder, "state.json") or "{}"), json.loads(read(folder, "conduct.json") or "{}")
    spec = json.loads(read(folder, "req_tests.json") or '{"reqs": [], "test_dirs": []}')
    ledger, beat, report = read(folder, "ledger.md") or "", read(folder, "beat.txt") or "", read(folder, "walk_report.md") or ""
    raw = state
    state = {"referenced_ids": sorted(set(CITED_ID.findall(beat + "\n" + report))), "ledger_ids": LEDGER_ROW.findall(ledger), **state}
    out = {"conduct_check": event_gate(folder, strike=True), "merge_evidence_check": merge_evidence_check.violations(json.loads(read(folder, "merge_evidence.json"))) if read(folder, "merge_evidence.json") else [], **state_gates(state, time.time() if now is None else now, fleet=bool(raw)),
           "req_test_presence_check": req_test_presence_check.check(dict(spec, test_dirs=[folder / d for d in spec["test_dirs"]])),
           "evidence_lines_check": evidence_lines_check.check(state["evidence"]["tsv"], state["evidence"]["rows"]) if state.get("evidence") else []}
    return {**out, **text_gates(read(folder, "ledger.md") or "", read(folder, "beat.txt") or "", cfg.get("ref"), date.fromisoformat(cfg["today"]) if "today" in cfg else date.today(),
                             read(folder, "walk_report.md"), json.loads(read(folder, "comment_verdicts.json") or "[]"), json.loads(read(folder, "relays.json") or "[]"), cfg.get("milestones", []), read(folder, "report.tsv") or "", cfg.get("unfinished", []))}


def info(folder):
    state = json.loads(read(pathlib.Path(folder), "state.json") or "{}")
    if not state:
        return []
    now = time.time()
    walked = [coord_status.walked_line(state["finished"])] if state.get("finished") else []
    return ["info: " + l for l in [builder_sweep.summary(state.get("builders", []), now)] + builder_sweep.report(state, now) + walked if l]


def emit(folder, kind, fields, now=None):
    utc = (now or datetime.utcnow()).strftime("%Y-%m-%dT%H:%MZ")
    stamped = fields.pop("at", None)
    at = now.replace(tzinfo=timezone.utc).timestamp() if now else time.time()
    if kind == "revived" and "id" in fields:
        fields = {**fields, "deadline_at": at + REVIVE_DELIVERY_SECONDS}
    event = {"t": stamped or utc, "kind": kind, **({"utc": utc} if kind == "stamp" else {}), **fields}
    with open(pathlib.Path(folder) / "events.jsonl", "a", encoding="utf-8") as f:
        f.write(json.dumps(event) + "\n")
    if kind in ("revived", "delivered") and "id" in fields:
        milestone(folder, "deliver:" + str(fields["id"]), at + REVIVE_DELIVERY_SECONDS, done=kind == "delivered")
    return event


def upsert_builder(folder, fields, now=None):
    path = pathlib.Path(folder) / "state.json"
    state = json.loads(read(pathlib.Path(folder), "state.json") or "{}")
    rows = state.setdefault("builders", [])
    row = next((b for b in rows if b.get("id") == fields["id"]), None)
    if row is None:
        row = {"started": time.time() if now is None else now}
        rows.append(row)
    for k, v in fields.items():
        row[k] = str(v).lower() in ("1", "true", "yes") if k == "host_up" else float(v) if k in ("started", "last_push") else v
    path.write_text(json.dumps(state), encoding="utf-8")
    return row


def require(folder, name, spec):
    path = pathlib.Path(folder) / "conduct.json"
    cfg = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
    cfg.setdefault("check", {})[name] = spec
    path.write_text(json.dumps(cfg), encoding="utf-8")


STATE_FIELDS = ("hour", "takeover", "cap_reply")


def set_field(folder, key, value):
    if key not in STATE_FIELDS or not isinstance(value, dict):
        raise ValueError(f"state field must be one of {', '.join(STATE_FIELDS)} with an object value")
    path = pathlib.Path(folder) / "state.json"
    state = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
    state[key] = value
    path.write_text(json.dumps(state), encoding="utf-8")


def upsert_state(folder, key, ident, item):
    path = pathlib.Path(folder) / "state.json"
    state = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
    state[key] = [m for m in state.get(key, []) if m.get(ident) != item[ident]] + [item]
    path.write_text(json.dumps(state), encoding="utf-8")


def milestone(folder, name, deadline_at, done=False):
    upsert_state(folder, "milestones", "name", {"name": name, "deadline_at": deadline_at, "done": done})


def commitment(folder, cid, due, run_id=None, closed=False):
    upsert_state(folder, "commitments", "id", {"id": cid, "due": due, "closed": closed, **({"run_id": run_id} if run_id else {})})


def main(argv):
    if argv[1:2] == ["milestone"] and len(argv) > 4:
        milestone(argv[2], argv[3], float(argv[4]), "--done" in argv)
        return 0
    if argv[1:2] == ["produce"] and len(argv) > 2:
        return coord_state_producer.main(argv[2:])
    if argv[1:2] == ["state"] and len(argv) > 4:
        set_field(argv[2], argv[3], json.loads(argv[4]))
        return 0
    if argv[1:2] == ["commitment"] and len(argv) > 4:
        commitment(argv[2], argv[3], float(argv[4]), next((a[9:] for a in argv[5:] if a.startswith("--run-id=")), None), "--closed" in argv)
        return 0
    if argv[1:2] == ["emit"] and len(argv) > 3:
        emit(argv[2], argv[3], dict(a.split("=", 1) for a in argv[4:]))
        return 0
    if argv[1:2] == ["builder"] and len(argv) > 3:
        upsert_builder(argv[2], dict(a.split("=", 1) for a in argv[3:]))
        return 0
    if argv[1:2] == ["require"] and len(argv) > 4:
        require(argv[2], argv[3], json.loads(argv[4]))
        return 0
    if argv[1:2] == ["gates"] and len(argv) > 2:
        found = gates(argv[2])
        if "--self-test" in argv:
            silent = [g for g, v in found.items() if not v]
            print(f"{len(found) - len(silent)} of {len(found)} gates fire" + (": silent " + ", ".join(silent) if silent else ""))
            return 1 if silent else 0
        bad = [f"{g}: {v}" for g, vs in found.items() for v in vs]
        print("\n".join(bad + info(argv[2])))
        return 1 if bad else 0
    events = [json.loads(l) for l in open(argv[1]) if l.strip()]
    dues = [tuple(a[6:].split(",")) for a in argv[2:] if a.startswith("--due=")]
    busy = next((int(a[7:]) for a in argv[2:] if a.startswith("--busy=")), 0)
    rewalk = [a[10:] for a in argv[2:] if a.startswith("--rewalk=")]
    extra = {a[8:].split("=", 2)[0]: json.loads(a[8:].split("=", 2)[1]) for a in argv[2:] if a.startswith("--check=")}
    bad = violations(events, dues, busy, "--merge-ci" in argv, rewalk, **extra)
    print("\n".join(bad + [l for l in [strike_line(events, dues)] if l]))
    return 1 if bad else 0

def stall_unhandled(events, _):
    ids = lambda kind: {e.get("id") for e in events if e.get("kind") == kind}
    out = [f"{i}: INTERNAL_ERROR not resubmitted" for i in sorted(ids("internal_error") - ids("resubmit"))]
    out += [f"{i}: stalled, not archived" for i in sorted(ids("stalled") - ids("archive"))]
    return out + ([] if any(e.get("kind") == "watcher" for e in events) else ["watcher not live"])

CHECKS["stall_unhandled"] = stall_unhandled


def unwatched_runs(events, _):
    watched = {e.get("run") for e in events if e.get("kind") == "watcher"}
    return [f"REQ-1366 run {e['id']} is running with no watcher" for e in events if e.get("kind") == "run" and e.get("state") == "running" and e["id"] not in watched]


CHECKS["unwatched_runs"] = unwatched_runs


def ci_unsubmitted(events, _):
    ci = {e.get("branch") for e in events if e.get("kind") == "ci_submit"}
    out = [f"REQ-1362 builder {e['id']} is DONE and full CI for {e['branch']} is not submitted" for e in events if e.get("kind") == "builder_done" and e["branch"] not in ci]
    return out + [f"REQ-1360 CI for {e['branch']} has no dev baseline to compare" for e in events if e.get("kind") == "ci_submit" and not e.get("baseline")]


CHECKS["ci_unsubmitted"] = ci_unsubmitted


def walk_gaps(events, _):
    clean = {e.get("id") for e in events if e.get("kind") == "ci_clean"}
    out = [f"REQ-1363 WAITING walk {e['id']} is redispatched without {k}" for e in events if e.get("kind") == "walk_waiting" for k in ("build_run", "app", "row") if not e.get(k)]
    out += [f"REQ-1365 walk {e['id']} PASS and CI not clean" for e in events if e.get("kind") == "walk_pass" and e["id"] not in clean]
    return out + [f"REQ-1361 redispatch of {e['from']} is named {e['name']}, want {walk_policy.redispatch_name(e['from'])}" for e in events if e.get("kind") == "redispatch" and e["name"] != walk_policy.redispatch_name(e["from"])]


CHECKS["walk_gaps"] = walk_gaps

def silent_walker(events, minutes):
    last, now = {}, max((when(e["t"]) for e in events), default=None)
    ended = {e.get("id") for e in events if e.get("kind") in ("walk_end", "close")}
    for e in (x for x in events if x.get("kind") in ("walk_start", "walker_output")):
        last[e["id"]] = max(last.get(e["id"], when(e["t"])), when(e["t"]))
    fresh = {e["id"]: when(e["t"]) for e in events if e.get("kind") == "relaunch"}
    return [f"{i}: silent {int((now - t).total_seconds() // 60)} min, terminate and relaunch" for i, t in sorted(last.items())
            if i not in ended and now - t > timedelta(minutes=minutes) and not fresh.get(i, t - timedelta(1)) >= t]

CHECKS["silent_walker"] = silent_walker


def gate_wait_unclosed(events, minutes):
    out = []
    for g in (x for x in events if x.get("kind") == "gate_wait"):
        end = when(g["t"]) + timedelta(minutes=minutes)
        within = lambda e: when(g["t"]) <= when(e["t"]) <= end
        out += [f"{g['id']}: gate-waiting builder has no {k} within {minutes} min" for k in ("ack", "close")
                if not any(e.get("kind") == k and e.get("id") == g["id"] and within(e) for e in events)]
        if not any(e.get("kind") == "refill" and within(e) for e in events):
            out.append(f"{g['id']}: gate-waiting builder's slot not refilled within {minutes} min")
    return out

CHECKS["gate_wait_unclosed"] = gate_wait_unclosed


def resume_unordered(events, _):
    out = []
    for r in (x for x in events if x.get("kind") == "resume"):
        mine = lambda kind: sorted((when(e["t"]) for e in events if e.get("kind") == kind and e.get("id") == r["id"] and when(e["t"]) >= when(r["t"])))
        if not mine("received"):
            out.append(f"{r['id']}: resume at {r['t']} has no RECEIVED reply")
        go = mine("go")
        out += [f"{r['id']}: work at {e['t']} before GO" for e in events if e.get("kind") == "work" and e.get("id") == r["id"]
                and when(e["t"]) >= when(r["t"]) and (not go or when(e["t"]) < go[0])]
    return out

CHECKS["resume_unordered"] = resume_unordered


def go_refill_wrong(events, _):
    out = []
    for g in (x for x in events if x.get("kind") == "go" and (x.get("first") or x.get("runs"))):
        after = [e for e in events if when(e["t"]) >= when(g["t"])]
        starts = [e for e in after if e.get("kind") == "refill_start"]
        if g.get("first") and (not starts or starts[0].get("id") != g["first"]):
            out.append(f"go at {g['t']}: first refill is not {g['first']}")
        watch = [e for e in after if e.get("kind") == "watcher"]
        out += [f"go at {g['t']}: run {r} missing from the watcher" for r in g.get("runs", []) if not watch or r not in watch[-1].get("runs", [])]
    return out

CHECKS["go_refill_wrong"] = go_refill_wrong


def walk_on_failing_workspace(events, _):
    stats = {e["id"]: (e["bad"], e["runs"]) for e in events if e.get("kind") == "ws_stats"}
    ok = set(coord_status.walk_workspaces(stats))
    return [f"{e['id']}: walk sent to a workspace that failed most runs" for e in events if e.get("kind") == "walk_dispatch" and e["id"] in stats and e["id"] not in ok]

CHECKS["walk_on_failing_workspace"] = walk_on_failing_workspace


def prerelease_early(events, _):
    out = []
    for e in events:
        if e.get("kind") != "prerelease_publish":
            continue
        for k, kind in (("suites", "suites_green"), ("early walk", "early_walk_pass")):
            if not any(x.get("kind") == kind and when(x["t"]) <= when(e["t"]) for x in events):
                out.append(f"D-EARLYWALK: pre-release published before {k} was green")
    return out


CHECKS["prerelease_early"] = prerelease_early


_TTFUC_MATCH = re.search(r"^TTFUC_BASELINE_SECONDS = (\d+)", (pathlib.Path(__file__).resolve().parent.parent / "agent" / "agent" / "inspire_lib.py").read_text(encoding="utf-8"), re.M)
TTFUC_BASELINE_S = int(_TTFUC_MATCH.group(1)) if _TTFUC_MATCH else 0


def ttfuc_rerun(d):
    base = d.get("baseline", TTFUC_BASELINE_S)
    out = []
    if d["state"] == "FAILED" and not d.get("rerun_submitted"):
        out.append("failed run has no rerun")
    if d.get("measured") is not None and d["measured"] > base:
        out.append("TTFUC %ds is over the %ds baseline" % (d["measured"], base))
    return out


GIT_SUB_OPTS = {
    "commit": ("FmcCtU", "uS", "n", "file= author= date= message= reedit-message= reuse-message= fixup= squash= trailer= template= cleanup= unified= "
               "inter-hunk-context= pathspec-from-file= quiet verbose reset-author signoff edit status gpg-sign all include interactive patch only "
               "no-verify dry-run short branch ahead-behind porcelain long null amend no-post-rewrite untracked-files pathspec-file-nul allow-empty "
               "allow-empty-message"),
    "push": ("o", "", "", "repo= recurse-submodules= receive-pack= exec= push-option= verbose quiet all branches mirror delete tags dry-run porcelain "
             "force force-with-lease force-if-includes thin set-upstream progress prune no-verify follow-tags signed atomic ipv4 ipv6"),
    "merge": ("sXmF", "S", "", "cleanup= strategy= strategy-option= message= file= into-name= stat summary compact-summary log squash commit edit ff "
              "ff-only rerere-autoupdate verify-signatures verbose quiet abort quit continue allow-unrelated-histories progress gpg-sign autostash "
              "overwrite-ignore signoff no-verify"),
    "am": ("Cp", "S", "n", "quoted-cr= whitespace= directory= exclude= include= patch-format= resolvemsg= empty= interactive no-verify binary 3way quiet "
           "signoff utf8 keep keep-non-patch message-id keep-cr scissors ignore-space-change ignore-whitespace reject continue resolved skip abort "
           "quit show-current-patch retry allow-empty committer-date-is-author-date ignore-date rerere-autoupdate gpg-sign rebasing"),
    "pull": ("sXj", "S", "", "strategy= strategy-option= jobs= depth= deepen= shallow-since= shallow-exclude= upload-pack= refmap= cleanup= rebase "
             "recurse-submodules gpg-sign verify-signatures quiet verbose commit edit ff ff-only squash stat summary log signoff autostash "
             "allow-unrelated-histories all append unshallow update-shallow ipv4 ipv6 force keep prune tags dry-run no-verify progress set-upstream"),
    "rebase": ("CxsX", "Sr", "", "onto= trailer= whitespace= empty= exec= strategy= strategy-option= keep-base no-verify quiet verbose no-stat signoff "
               "committer-date-is-author-date reset-author-date ignore-date ignore-whitespace force-rebase no-ff continue skip abort quit edit-todo "
               "show-current-patch apply merge interactive preserve-merges rerere-autoupdate keep-empty autosquash update-refs gpg-sign autostash "
               "allow-empty-message rebase-merges fork-point root reschedule-failed-exec reapply-cherry-picks"),
}


def git_long_names(longs):
    names = {}
    for n in longs.split():
        base = n.rstrip("=")
        names.setdefault(base[3:] if base.startswith("no-") else "no-" + base, False)
        names[base] = n.endswith("=")
    return names


def git_sub_opts(sub, args):
    shorts, optarg, noverify, longs = GIT_SUB_OPTS.get(sub, ("", "", "", ""))
    names, opts, pos, i = git_long_names(longs), [], [], 0
    while i < len(args):
        a = args[i]
        i += 1
        if a == "--":
            return opts, pos + args[i:]
        if a.startswith("--"):
            key, eq, _ = a[2:].partition("=")
            hits = [key] if key in names else [n for n in names if n.startswith(key)]
            if len(hits) == 1:
                opts.append(hits[0])
                i += names[hits[0]] and not eq
        elif a.startswith("-") and len(a) > 1:
            for k, ch in enumerate(a[1:], 2):
                if ch in shorts or ch in optarg:
                    i += ch in shorts and k == len(a)
                    break
                opts.append("no-verify" if ch in noverify else "-" + ch)
        else:
            pos.append(a)
    return opts, pos


SHELL_SEPS = (";", "&&", "||", "|", "&", "\n", "(", ")", "`")
SHELL_PUNCT = "();<>|&\n`"
PUNCT_RUN = re.compile(r"&&|\|\||&>>?|[<>]+&?|[;|&()`\n]")
SHELLS = ("sh", "bash", "zsh", "dash", "ksh")
SHELL_WRAPPERS = {"env": ("-u --unset -C --chdir -S --split-string", 0), "timeout": ("-s --signal -k --kill-after", 1),
                  "sudo": ("-u -g -h -p -U -C -D -R -T -r -t --user --group --host --prompt --other-user --chdir --role --type --command-timeout", 0),
                  "doas": ("-u -C", 0), "nice": ("-n --adjustment", 0), "ionice": ("-c -n -p --class --classdata --pid", 0),
                  "stdbuf": ("-i -o -e --input --output --error", 0), "time": ("-f -o --format --output", 0), "exec": ("-a", 0),
                  "xargs": ("-I -L -n -P -s -d -E -a --max-args --max-procs --max-chars --max-lines --delimiter --arg-file --eof --replace", 0),
                  "nohup": ("", 0), "command": ("", 0), "builtin": ("", 0)}
ASSIGNMENT = re.compile(r"^[A-Za-z_]\w*=")
HEREDOC = re.compile(r"<<-?[ \t]*(['\"]?)(\w+)\1([^\n]*)\n(.*?)\n[ \t]*\2[ \t]*(?=\n|$)", re.S)
RESERVED = ("if", "then", "elif", "else", "while", "until", "do", "!", "{", "}", "fi", "done", "esac", "coproc")
GIT_CONFIG_READS = ("--get", "--get-all", "--get-regexp", "--get-urlmatch", "--list", "-l", "--unset", "--unset-all", "get", "list", "unset")
GIT_VALUE_OPTS = ("-C", "-c", "--git-dir", "--work-tree", "--namespace", "--config-env", "--super-prefix")


def shell_scan(text):
    out, subs, quote, i = [], [], "", 0
    while i < len(text):
        c = text[i]
        if c == "\\" and quote != "'":
            out.append(text[i:i + 2])
            i += 2
            continue
        if c in "'\"" and quote in ("", c):
            quote = "" if quote else c
        elif quote == '"' and (c == "`" or text.startswith("$(", i)):
            start = i + 2 if c == "$" else i + 1
            j, depth = start, 1
            while j < len(text) and depth:
                depth += (text[j] == "(") - (text[j] == ")") if c == "$" else -(text[j] == "`")
                j += 1
            subs.append(text[start:j - 1 if not depth else j])
            out.append(text[i:j])
            i = j
            continue
        elif c == "#" and not quote and (not out or out[-1][-1:] in " \t\r\n;&|()<>"):
            j = text.find("\n", i)
            i = len(text) if j < 0 else j
            continue
        out.append(c)
        i += 1
    return "".join(out), subs


def shell_tokens(text):
    lex = shlex.shlex(shell_scan(text)[0], posix=True, punctuation_chars=SHELL_PUNCT)
    lex.whitespace, lex.whitespace_split, lex.commenters = " \t\r", True, ""
    try:
        return [p for t in lex for p in (PUNCT_RUN.findall(t) if t and set(t) <= set(SHELL_PUNCT) else [t])]
    except ValueError:
        return [t for line in text.splitlines() for t in (shell_tokens(line) if "\n" in text else line.split()) + ["\n"]]


def shell_units(text):
    units, cur, skip, sep, here = [], [], False, "", None
    for t in shell_tokens(text):
        if t in SHELL_SEPS:
            units.append((cur, sep, here))
            cur, skip, sep, here = [], False, t, None
        elif set(t) <= set("<>&"):
            if cur and len(cur[-1]) == 1 and cur[-1].isdigit():
                cur.pop()
            skip = "<<<" if t == "<<<" else True
        elif skip:
            here, skip = t if skip == "<<<" else here, False
        else:
            cur.append(t)
    units.append((cur, sep, here))
    return units


def shell_segments(text):
    return [seg for seg, _, _ in shell_units(text)]


def piped_text(argv):
    name = argv[0].rsplit("/", 1)[-1] if argv else ""
    if name == "echo":
        args = argv[1:]
        while args and re.fullmatch(r"-[neE]+", args[0]):
            args = args[1:]
        return " ".join(args)
    return "\n".join(argv[1:]).replace("\\n", "\n") if name == "printf" else None


def heredoc(m):
    head = shell_segments(m.string[m.string.rfind("\n", 0, m.start()) + 1:m.start()])[-1]
    tail = shell_segments(m.group(3))
    body = [shell_script(argv[0].rsplit("/", 1)[-1], argv, m.group(4)) for r in [head] + tail[1:2] * (m.group(3).lstrip()[:1] == "|") if (argv := unwrap(r, {}))]
    return f"<< {m.group(2)}{m.group(3)}" + (f"\n{HEREDOC.sub(heredoc, m.group(4))}" if m.group(4) in body else "")


def commands(cmd, depth=0, env=None):
    env = {} if env is None else env
    out, prev, text = [], [], HEREDOC.sub(heredoc, str(cmd or ""))
    if depth < 3:
        for body in shell_scan(text)[1]:
            out += commands(body, depth + 1, dict(env))
    for seg, sep, here in shell_units(text):
        senv = dict(env)
        argv = unwrap(seg, senv)
        stdin, prev = here if here is not None else piped_text(prev) if sep == "|" else None, argv
        name = argv[0].rsplit("/", 1)[-1] if argv else ""
        if name == "export":
            env.update(t.split("=", 1) for t in argv[1:] if ASSIGNMENT.match(t))
        elif name == "unset":
            for t in argv[1:]:
                env.pop(t, None)
        script = shell_script(name, argv, stdin)
        if script is not None and depth < 3:
            out += commands(script, depth + 1, senv)
        elif argv:
            out.append([name] + (git_env_config(senv) if name == "git" else []) + argv[1:])
    return out


def unwrap(argv, env):
    while argv:
        name = argv[0].rsplit("/", 1)[-1]
        if argv[0] in RESERVED:
            argv = argv[1:]
            continue
        if ASSIGNMENT.match(argv[0]):
            env.update([argv[0].split("=", 1)])
            argv = argv[1:]
            continue
        if name not in SHELL_WRAPPERS:
            return argv
        spec, skip = SHELL_WRAPPERS[name]
        vals, i = spec.split(), 1
        while i < len(argv) and argv[i].startswith("-"):
            a = argv[i]
            i += 1
            if a == "--":
                break
            if name == "env" and (a in ("-", "--ignore-environment") or re.fullmatch(r"-[0v]*i[0iv]*", a)):
                env.clear()
            key, attached = (a.partition("=")[0], a.partition("=")[2]) if a.startswith("--") else (a[:2], a[2:])
            if key not in vals:
                continue
            val = attached or (argv[i] if not attached and "=" not in a and i < len(argv) else "")
            i += not attached and "=" not in a
            if name == "env" and key in ("-u", "--unset"):
                env.pop(val, None)
            elif name == "env" and key in ("-S", "--split-string"):
                argv = argv[:i] + shell_tokens(val) + argv[i:]
        argv = argv[i + skip:]
    return argv


def shell_script(name, argv, stdin=None):
    if name == "eval":
        return " ".join(argv[1:])
    if name not in SHELLS:
        return None
    i, reads = 1, False
    while i < len(argv) and argv[i][:1] in ("-", "+") and argv[i] not in ("-", "--"):
        a = argv[i]
        i += 1
        if a in ("-o", "+o", "-O", "+O", "--rcfile", "--init-file"):
            i += 1
        elif not a.startswith("--") and "c" in a[1:]:
            return argv[i] if i < len(argv) else None
        else:
            reads |= not a.startswith("--") and "s" in a[1:]
    return stdin if reads or argv[i:i + 1] in ([], ["-"]) or argv[i:] == ["--"] else None


def git_env_config(env):
    try:
        pairs = shlex.split(env.get("GIT_CONFIG_PARAMETERS", ""))
    except ValueError:
        pairs = []
    count = env.get("GIT_CONFIG_COUNT", "")
    pairs += [f"{env.get(f'GIT_CONFIG_KEY_{k}', '')}={env.get(f'GIT_CONFIG_VALUE_{k}', '')}" for k in range(min(int(count), 64) if count.isdigit() else 0)]
    return [t for pair in pairs for t in ("-c", pair)]


def git_argv(argv):
    rest, opts, i = argv[1:], [], 0
    while i < len(rest) and rest[i].startswith("-"):
        o = rest[i]
        name, eq, val = o.partition("=")
        if o in GIT_VALUE_OPTS and i + 1 < len(rest):
            opts.append((o, rest[i + 1]))
            i += 2
            continue
        if o.startswith(("-c", "-C")) and not o.startswith("--") and len(o) > 2:
            opts.append((o[:2], o[2:]))
        else:
            opts.append((name, val) if eq and name in GIT_VALUE_OPTS else (o, ""))
        i += 1
    return opts, (rest[i] if i < len(rest) else ""), rest[i + 1:]


def git_calls(cmd):
    return [git_argv(a) for a in commands(cmd) if a[0] == "git"]


def git_hook_bypass(cmd):
    for opts, sub, args in git_calls(cmd):
        if any(k in ("-c", "--config-env") and v.lower().startswith("core.hookspath") for k, v in opts):
            return True
        if [o for o in git_sub_opts(sub, args)[0] if o in ("no-verify", "verify")][-1:] == ["no-verify"]:
            return True
        keys = [k for k, a in enumerate(args) if a.lower().startswith("core.hookspath")]
        if sub == "config" and keys and keys[0] + 1 < len(args) and not set(args) & set(GIT_CONFIG_READS):
            return True
    return False


def hook_bypassed(events, _):
    return [f"REQ-1586 {x.get('t', '')}: git hook bypass: {x['cmd']}" for x in events if x.get("kind") == "action" and git_hook_bypass(x.get("cmd", ""))]

CHECKS["hook_bypassed"] = hook_bypassed


if __name__ == "__main__":
    sys.exit(main(sys.argv))
