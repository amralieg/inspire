def escalate_after(failed_walks, now, deadline):
    if now >= deadline and failed_walks:
        return {"builder": "opus", "reason": "gate-failed-twice", "evidence": list(failed_walks)}
    return None


def strike16(runs, done, now, deadline, rows=("REQ-800", "REQ-608 R03")):
    if any(r["live"] for r in runs):
        return {"action": "wait"}
    if done:
        return {"action": "none"}
    if now >= deadline:
        return {"action": "close_and_handoff", "close": [r["id"] for r in runs], "builder": "opus", "owns": list(rows)}
    return {"action": "wait"}
