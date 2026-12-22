def model_for(tag):
    """REQ-0868: Opus only for a task tagged gate-failed-twice."""
    return "opus" if tag.startswith("OPUS: gate-failed-twice") else "sonnet"


def sessions_to_close(sessions, acked, now_close=()):
    """REQ-0876: close the sessions flagged now, plus each one whose DONE/CLOSE was acknowledged."""
    return [s["id"] for s in sessions if s["id"] in now_close or s["id"] in acked]
