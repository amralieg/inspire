def escalate_after(failed_walks, now, deadline):
    if now >= deadline and failed_walks:
        return {"builder": "opus", "reason": "gate-failed-twice", "evidence": list(failed_walks)}
    return None
