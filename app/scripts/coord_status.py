def route_walk_cmds(session, row, state, viewports=("desktop", "laptop")):
    if state != "Finished":
        return []
    return [f"node route_walk.mjs --session {session} {row} --viewport {v}" for v in viewports]


def walked_line(rows):
    return f"{sum(1 for r in rows if r.get('walked'))} of {len(rows)} rows walked"


def continuation(waiting, state):
    if state != "SUCCESS":
        return None
    return f"{waiting['cmd'].format(**waiting['args'])} {waiting['rows']}"


def merge_or_reason_violations(requests):
    return [f"{r['id']}: due and neither merged nor given a reason with owner and ETA" for r in requests
            if not r.get("merged") and not (r.get("reason") and r.get("owner") and r.get("eta"))]
