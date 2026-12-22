def stalled_sessions(sessions, now, silent_limit=1500):
    return [s["name"] for s in sessions if s.get("state") == "live" and now - s["last_output"] > silent_limit]


def slot_shortfall(live, target, now, deadline):
    return {"to_start": max(target - live, 0), "overdue": now > deadline and live < target}
