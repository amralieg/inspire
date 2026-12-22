def model_for(tag):
    """REQ-0868: Opus only for a task tagged gate-failed-twice."""
    return "opus" if tag.startswith("OPUS: gate-failed-twice") else "sonnet"
