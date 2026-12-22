import datetime

FMT = "%Y-%m-%dT%H:%MZ"


def utc_stamp(now=None):
    return (now or datetime.datetime.now(datetime.timezone.utc)).strftime(FMT)


def drift_minutes(stamp, now=None):
    t = datetime.datetime.strptime(stamp, FMT).replace(tzinfo=datetime.timezone.utc)
    n = now or datetime.datetime.now(datetime.timezone.utc)
    return (t - n).total_seconds() / 60.0


def merge_deadline(deadline, now, on_dev, failing_step=None, fix_builder=None):
    if on_dev:
        return "ON_DEV"
    if now <= deadline:
        return "WAITING"
    if not failing_step or not fix_builder:
        raise ValueError("overdue: name the failing CI step and its fix builder")
    return "OVERDUE %s fix=%s" % (failing_step, fix_builder)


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


def refill_count(live, target=14):
    return max(0, target - live)


def stale_state_files(mtimes, now, max_age):
    return sorted(p for p, t in mtimes.items() if now - t > max_age)


def go_reply(messages):
    return "GO" if "RECEIVED" in messages else None


def handover_complete(acks, pending):
    return "GO ACK" in acks and not pending


def slots_and_report(live, cap, reported, required):
    return {"start": max(0, cap - live), "missing": [r for r in required if r not in reported]}


def sweep_due(last_run, now, interval):
    return last_run is None or now - last_run >= interval


def refill_starts(live, target, queued):
    return min(max(0, target - live), queued)


def walk_gate(blocking_runs):
    active = sorted(blocking_runs)
    return {"run": not active, "waiting_on": active, "cleanup_after": bool(active)}


def stray_runs(running, expected):
    return sorted(set(running) - set(expected))


def classify_ci(failed_checks, drift_checks, flake_checks):
    if not failed_checks:
        return "CLEAN"
    if set(failed_checks) & set(drift_checks):
        return "REAL"
    if set(failed_checks) <= set(flake_checks):
        return "FLAKE"
    return "REAL"


def release_walks(needs, ended):
    return sorted(w for w, deps in needs.items() if set(deps) <= set(ended))


def rebase_missing(done):
    return [s for s in ("ci", "review", "merge", "walk") if s not in done]


def silent_sessions(last_activity, now, max_idle):
    return sorted(s for s, t in last_activity.items() if now - t > max_idle)
