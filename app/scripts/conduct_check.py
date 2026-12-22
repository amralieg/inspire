import datetime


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
