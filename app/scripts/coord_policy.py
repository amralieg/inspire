def model_for(tag):
    """REQ-0868: Opus only for a task tagged gate-failed-twice."""
    return "opus" if tag.startswith("OPUS: gate-failed-twice") else "sonnet"


def sessions_to_close(sessions, acked, now_close=()):
    """REQ-0876: close the sessions flagged now, plus each one whose DONE/CLOSE was acknowledged."""
    return [s["id"] for s in sessions if s["id"] in now_close or s["id"] in acked]


def opus_over_cap(hour_spend, cap=8.0):
    """REQ-0878: dollars of Opus spend above the hourly cap (0 when within it)."""
    return max(0, round(hour_spend.get("opus", 0) - cap, 2))
