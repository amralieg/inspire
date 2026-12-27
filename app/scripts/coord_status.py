def route_walk_cmds(session, row, state, viewports=("desktop", "laptop")):
    if state != "Finished":
        return []
    return [f"node route_walk.mjs --session {session} {row} --viewport {v}" for v in viewports]


def walked_line(rows):
    return f"{sum(1 for r in rows if r.get('walked'))} of {len(rows)} rows walked"

def walk_workspaces(stats, max_fail=0.5):
    return [w for w, (bad, runs) in stats.items() if not runs or bad / runs <= max_fail]

def continuation(waiting, state):
    if state != "SUCCESS":
        return None
    return f"{waiting['cmd'].format(**waiting['args'])} {waiting['rows']}"
