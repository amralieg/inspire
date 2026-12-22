import datetime

BEAT_EVERY_MIN = 30


def beat_due(last_beat, now):
    return (now - last_beat) >= datetime.timedelta(minutes=BEAT_EVERY_MIN)


def non_admin_403(status, is_admin, log):
    if status == 403 and not is_admin:
        log.append("non-admin 403 recorded")
        return True
    return False


def idle_dispositions(builders):
    return {b["id"]: ("merge" if b.get("unmerged") and b.get("tests_green") else "close") for b in builders if b.get("idle")}


TARGET_LIVE = 14


def refill_count(live, target=TARGET_LIVE):
    return max(0, target - live)


def land_ready(merges, ci_state):
    return [m for m in merges if ci_state.get(m) == "green"]


def watchers_to_check(ci_runs, mvp_runs):
    return sorted(r for r, s in {**ci_runs, **mvp_runs}.items() if s not in ("green", "done"))


def tick_line(live, ci_runs, mvp_runs, merges):
    parts = [f"refill {refill_count(live)}", f"land {','.join(land_ready(merges, ci_runs)) or 'none'}", f"check {','.join(watchers_to_check(ci_runs, mvp_runs)) or 'none'}"]
    return "tick: " + "; ".join(parts)
