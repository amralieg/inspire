

def staffing_gap(live, target=6):
    return max(0, target - len(live))


def beat_has_milestones(text):
    import re
    return bool(re.search(r"(?im)^\s*milestone\b.*\b\d{4}-\d{2}-\d{2}", text))


def mergeable_lanes(lanes):
    return [l for l in lanes if l.get("ci") == "green" and not l.get("merged")]


def deadline_violations(lanes, past_deadline):
    if not past_deadline:
        return []
    return [l["name"] for l in lanes if not l.get("merged") and not (l.get("blocker") or "").strip()]


def rerun_action(idle_workspaces):
    return ("start", idle_workspaces[0]) if idle_workspaces else ("queue", None)


def merge_now(lanes, past_deadline):
    out = []
    for l in lanes:
        if l.get("merged") or not l.get("run_clean"):
            continue
        if l["name"] == "gen labels" or past_deadline:
            out.append(l["name"])
    return out


def reset_asks(asks):
    return [a for a in asks if not a.get("done")]


def refill_plan(builders, target=14):
    close = [b["id"] for b in builders if b.get("state") in ("DONE", "BLOCKED", "WAITING")]
    return close, max(0, target - (len(builders) - len(close)))


def unresolved_checks(checks):
    return [k for k, v in checks.items() if not v or v.startswith("<")]


def heartbeat_line(live, target, closed):
    return "HEARTBEAT live %d/%d, closed %d, dispatch %d" % (live, target, closed, max(0, target - live))


def relay_line(name, state, session):
    return " ".join(p for p in ("relay:", name, state, session) if p)


def dispatch_needed(live, target=14):
    return max(0, target - live)


def reds_to_reopen(runs, final_head):
    return [r["suite"] for r in runs if r["head"] == final_head and not r["ok"]]


def next_high_issue(rows):
    return next((r for r in rows if r.get("severity") == "High" and r.get("state") == "OPEN" and not r.get("owner")), None)


def walk_block_reason(state):
    for step in ("build", "install"):
        if state.get(step) != "SUCCESS":
            return "%s %s" % (step, state.get(step))
    return None


def issues_missing_severity(rows):
    return [r["id"] for r in rows if r.get("severity") not in ("Critical", "High", "Medium", "Low", "Very Low")]
