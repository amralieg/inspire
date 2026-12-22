import json
import re
import sys

SCOUT_MIN_CALLS = 3


def unscouted_batches(events):
    return [
        e["id"]
        for e in events
        if e.get("kind") == "lookup_batch"
        and e.get("calls", 0) >= SCOUT_MIN_CALLS
        and e.get("agent") != "scout"
    ]


OPUS_TAG = re.compile(r"^OPUS: gate-failed-twice\s+\S+")


def untagged_opus(events):
    return [
        e["id"]
        for e in events
        if e.get("kind") == "session_create"
        and "opus" in e.get("model", "")
        and not OPUS_TAG.match(e.get("tag", ""))
    ]


def missed_deadlines(events):
    posted = {e["name"]: e["at"] for e in events if e.get("kind") == "post"}
    return [
        e["name"]
        for e in events
        if e.get("kind") == "deadline" and posted.get(e["name"], "~") > e["due"]
    ]


def walks_without_result(events):
    done = {e["id"] for e in events if e.get("kind") == "walk_result"}
    return [e["id"] for e in events if e.get("kind") == "queued_walk" and e["id"] not in done]


MAX_WALKS = 6
WORKSPACES = 3


def walk_plan_violations(events):
    walks = [e for e in events if e.get("kind") == "walk"]
    found = []
    if len(walks) > MAX_WALKS:
        found.append(f"over_cap:{len(walks)}")
    spread = len({w.get("workspace") for w in walks})
    if walks and spread < min(WORKSPACES, len(walks)):
        found.append(f"unspread:{spread}")
    return found


def unclosed_sessions(events):
    closed = {e["session"] for e in events if e.get("kind") == "closed"}
    return [
        e["session"]
        for e in events
        if e.get("kind") in ("done", "close_request") and e["session"] not in closed
    ]


BUILDER_TARGET = 6
FEATURE_BUILDERS = 4


def builder_refill_short(events):
    return [
        e["at"]
        for e in events
        if e.get("kind") == "builder_count"
        and (e["live"] < BUILDER_TARGET or e["on_features"] < FEATURE_BUILDERS)
    ]


def selfwake_not_scout(events):
    return [e["at"] for e in events if e.get("kind") == "selfwake" and e.get("agent") != "scout"]


def selfwake_halts_work(events):
    return [e["at"] for e in events if e.get("kind") == "selfwake" and e.get("action") in ("pause", "stop")]


SELFWAKE_MINUTES = 10


def selfwake_gaps(events):
    minutes = [e["minute"] for e in events if e.get("kind") == "selfwake"]
    return [b for a, b in zip(minutes, minutes[1:]) if b - a > SELFWAKE_MINUTES]


def incomplete_run_posts(events):
    return [
        e["id"]
        for e in events
        if e.get("kind") == "run_post"
        and not (e.get("run_id") and e.get("state") and e.get("due") and e["due"] <= e["latest"])
    ]


def shown_under_target(events):
    return [e["at"] for e in events if e.get("kind") == "builder_report" and e["shown"] < e["target"]]


def go_unacked(events):
    acked = {e["id"] for e in events if e.get("kind") == "go_ack"}
    return [e["id"] for e in events if e.get("kind") == "go" and e["id"] not in acked]


def parked_merges(events):
    parked = set()
    found = []
    for e in events:
        kind = e.get("kind")
        if kind == "park":
            parked.add(e["branch"])
        elif kind == "unpark":
            parked.discard(e["branch"])
        elif kind == "merge" and e["branch"] in parked:
            found.append(e["branch"])
    return found


def overlapping_suites(events):
    running = set()
    found = []
    for e in events:
        if e.get("kind") == "suite_start":
            if running:
                found.append(e["id"])
            running.add(e["id"])
        elif e.get("kind") == "suite_end":
            running.discard(e["id"])
    return found


CRASH_LOAD = 90
RESUME_LOAD = 40


def dispatch_under_load(events):
    blocked = False
    found = []
    for e in events:
        if e.get("kind") == "load":
            if e["value"] > CRASH_LOAD:
                blocked = True
            elif e["value"] < RESUME_LOAD:
                blocked = False
        elif e.get("kind") == "dispatch" and blocked:
            found.append(e["id"])
    return found


def walk_scope_violations(events):
    return [
        e["id"]
        for e in events
        if e.get("kind") == "walk_action"
        and (e.get("action") == "grant" or (e.get("action") == "discover_schema" and e.get("discover_running")))
    ]


SCRATCH_APPS = 2


def extra_scratch_apps(events):
    seen = []
    found = []
    for e in events:
        if e.get("kind") != "install":
            continue
        if e["app"] not in seen:
            seen.append(e["app"])
        if len(seen) > SCRATCH_APPS:
            found.append(e["id"])
    return found


def unmatched_acceptance(events):
    return [
        e["id"]
        for e in events
        if e.get("kind") == "row" and not e.get("acceptance") and e.get("acceptance_used") != e.get("ask")
    ]


def superseded_without_link(events):
    return [
        e["id"]
        for e in events
        if e.get("kind") == "row" and e.get("state") == "SUPERSEDED" and not e.get("superseded_by")
    ]


def freeze_merges(events):
    frozen = False
    found = []
    for e in events:
        kind = e.get("kind")
        if kind == "freeze_start":
            frozen = True
        elif kind == "freeze_end":
            frozen = False
        elif kind == "merge" and frozen and e.get("touches_notebook"):
            found.append(e["branch"])
    return found


def rc_violations(events):
    merged = False
    published = 0
    found = []
    for e in events:
        if e.get("kind") == "agentic_merged":
            merged = True
        elif e.get("kind") == "prerelease":
            published += 1
            if not merged or published > 1:
                found.append(e["id"])
    return found


def unjustified_asks(events):
    return [
        e["id"]
        for e in events
        if e.get("kind") == "amr_ask" and not e.get("denial_quote") and not e.get("destructive")
    ]


def strike_followups_missed(events):
    landed = {}
    for e in events:
        if e.get("kind") == "lane_on_dev" and e.get("ls_remote"):
            landed.setdefault(e.get("lane"), []).append(str(e.get("at", "")))
    closed = {e.get("session") for e in events if e.get("kind") == "session_closed"}
    out = [e.get("lane") for e in events if e.get("kind") == "lane_deadline"
           and not any(at and at <= str(e.get("deadline", "")) for at in landed.get(e.get("lane"), []))]
    return out + [e.get("session") for e in events if e.get("kind") == "strike_close" and e.get("session") not in closed]


def walks_unrebuilt_after_script_fault(events):
    rebuilt = {e.get("walk") for e in events if e.get("kind") == "walk_rebuilt"}
    return [e.get("walk") for e in events if e.get("kind") == "walk_report" and e.get("status") == "WAITING"
            and e.get("root_cause") == "script_fault" and e.get("walk") not in rebuilt]


def closed_without_ci_rebase_merge_walk(events):
    need = ("ci_green", "rebase_clean", "merged", "walked")
    seen = {}
    out = []
    for e in events:
        k = e.get("kind")
        if k in need:
            seen.setdefault(e.get("row"), set()).add(k)
        elif k == "row_closed" and not set(need) <= seen.get(e.get("row"), set()):
            out.append(e.get("row"))
    return out


def closed_without_ui_ci_and_two_viewports(events):
    ci, views, out = set(), {}, []
    for e in events:
        k = e.get("kind")
        if k == "ui_ci_green":
            ci.add(e.get("row"))
        elif k == "walk_pass":
            views.setdefault(e.get("row"), set()).update(e.get("viewports", []))
        elif k == "row_closed" and not (e.get("row") in ci and len(views.get(e.get("row"), ())) >= 2):
            out.append(e.get("row"))
    return out


def merge_done_without_green_ci(events):
    green = {e.get("sha") for e in events if e.get("kind") == "ci_result" and e.get("state") == "green"}
    return [e.get("sha") for e in events if e.get("kind") == "merge_done" and e.get("sha") not in green]


def fixed_walks_not_rerun(events):
    started = {e.get("walk") for e in events if e.get("kind") == "walk_started"}
    return [e.get("walk") for e in events if e.get("kind") == "walk_report" and e.get("status") == "WAITING"
            and e.get("script_fault_fixed") and e.get("walk") not in started]


def waiting_runs_without_result(events):
    done = {e.get("run") for e in events if e.get("kind") == "walk_result" and e.get("verdict") in ("PASS", "FAIL")}
    return [e.get("run") for e in events if e.get("kind") == "walk_report" and e.get("status") == "WAITING"
            and e.get("run") not in done]


def relays_with_install_pending(events):
    installed = {e.get("walk") for e in events if e.get("kind") == "install_done"}
    return [e.get("walk") for e in events if e.get("kind") == "relay" and e.get("install_pending")
            and e.get("walk") not in installed]


def merges_missed_by_deadline(events):
    met = {}
    for e in events:
        if e.get("kind") == "merge_landed" and e.get("ls_remote"):
            met.setdefault(e.get("branch"), []).append(str(e.get("at", "")))
        elif e.get("kind") == "red_quoted" and e.get("dev_ci_run"):
            met.setdefault(e.get("branch"), []).append(str(e.get("at", "")))
    return [e.get("branch") for e in events if e.get("kind") == "merge_deadline"
            and not any(at and at <= str(e.get("due", "")) for at in met.get(e.get("branch"), []))]


CHECKS = {"REQ-0867": unscouted_batches, "REQ-0868": untagged_opus, "REQ-0869": missed_deadlines, "REQ-0870": walks_without_result, "REQ-0873": walk_plan_violations, "REQ-0876": unclosed_sessions, "REQ-0914": builder_refill_short, "REQ-0915": selfwake_not_scout, "REQ-0916": selfwake_halts_work, "REQ-0917": selfwake_gaps, "REQ-0926": incomplete_run_posts, "REQ-0929": shown_under_target, "REQ-1464": go_unacked, "D-1945": parked_merges, "D-2017": overlapping_suites, "D-2020": dispatch_under_load, "D-WALK": walk_scope_violations, "D-TEST14": extra_scratch_apps, "D-TRIAGE": unmatched_acceptance, "D-C1": superseded_without_link, "D-NBFREEZE": freeze_merges, "D-ONE-RC": rc_violations, "D-C74-1": unjustified_asks, "REQ-0842": strike_followups_missed, "REQ-1173": walks_unrebuilt_after_script_fault, "REQ-1176": closed_without_ci_rebase_merge_walk, "REQ-1178": closed_without_ui_ci_and_two_viewports, "REQ-1302": merge_done_without_green_ci, "REQ-1305": fixed_walks_not_rerun, "REQ-1308": waiting_runs_without_result, "REQ-1309": relays_with_install_pending, "REQ-1017": merges_missed_by_deadline}


def main(path):
    with open(path, encoding="utf-8") as handle:
        events = [json.loads(line) for line in handle if line.strip()]
    failed = 0
    for row, check in CHECKS.items():
        for item in check(events):
            print(f"{row}: {item}")
            failed = 1
    return failed


if __name__ == "__main__":
    sys.exit(main(sys.argv[1]))
