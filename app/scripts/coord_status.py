def route_walk_cmds(session, row, state, viewports=("desktop", "laptop")):
    if state != "Finished":
        return []
    return [f"node route_walk.mjs --session {session} {row} --viewport {v}" for v in viewports]


def walked_line(rows):
    return f"{sum(1 for r in rows if r.get('walked'))} of {len(rows)} rows walked"


def stalled_dev_violations(dev_commit_times, deadline, now, dispatch_list):
    if now < deadline or any(c <= deadline for c in dev_commit_times):
        return []
    if not dispatch_list:
        return [f"dev has no new commit by {deadline} and no dispatch list was sent"]
    return [f"dispatch {d.get('id')}: no deadline" for d in dispatch_list if not d.get("deadline")]


def merge_or_reason_violations(requests):
    return [f"{r['id']}: due and neither merged nor given a reason with owner and ETA" for r in requests
            if not r.get("merged") and not (r.get("reason") and r.get("owner") and r.get("eta"))]
