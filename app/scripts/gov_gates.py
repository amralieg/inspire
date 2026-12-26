def classify_ci(failed_checks, drift_checks, flake_checks):
    if not failed_checks:
        return "CLEAN"
    if set(failed_checks) & set(drift_checks):
        return "REAL"
    if set(failed_checks) <= set(flake_checks):
        return "FLAKE"
    return "REAL"


def rebase_missing(done):
    return [s for s in ("ci", "review", "merge", "walk") if s not in done]


def burn_beat(spend_usd, hours, cap=16.0):
    rate = spend_usd / hours if hours else 0.0
    return {"rate": rate, "action": "scout" if rate > cap else "continue"}


def lane_merge_ok(lanes, ci_green):
    if len(lanes) != 1:
        return False, "one lane per merge, got %d" % len(lanes)
    if not ci_green.get(lanes[0]):
        return False, "lane %s has no green CI" % lanes[0]
    return True, "ok"


def walk_queue(installed_at, deadline, walks):
    if installed_at is None:
        return {"state": "WAIT_INSTALL", "run": []}
    return {"state": "LATE" if installed_at > deadline else "READY", "run": list(walks)}


def due_status(due, now, state):
    if state == "DONE":
        return "DONE"
    return "OVERDUE" if now > due else "DUE"
