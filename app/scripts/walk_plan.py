def expand_queue(items):
    """REQ-0870: one walk entry per requested run of each queued item."""
    return [{"id": i["id"], "run": n} for i in items for n in range(1, int(i.get("runs", 1)) + 1)]


def plan_walks(walks, workspaces, cap=6):
    """REQ-0873: at most `cap` walks, spread round-robin over the workspaces; the rest are deferred."""
    plan = [dict(w, workspace=workspaces[i % len(workspaces)]) for i, w in enumerate(walks[:cap])]
    return plan, list(walks[cap:])
