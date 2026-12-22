def trim_live(live, target, protected=()):
    excess = len(live) - target
    if excess <= 0:
        return []
    return [n for n in reversed(live) if n not in protected][:excess]
