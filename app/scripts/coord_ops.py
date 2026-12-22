def stalled_sessions(sessions, now, silent_limit=1500):
    return [s["name"] for s in sessions if s.get("state") == "live" and now - s["last_output"] > silent_limit]
