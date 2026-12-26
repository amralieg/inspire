def expand_queue(items):
    """REQ-0870: one walk entry per requested run of each queued item."""
    return [{"id": i["id"], "run": n} for i in items for n in range(1, int(i.get("runs", 1)) + 1)]
