def route_walk_cmds(session, row, state, viewports=("desktop", "laptop")):
    if state != "Finished":
        return []
    return [f"node route_walk.mjs --session {session} {row} --viewport {v}" for v in viewports]


def walk_close_blockers(rows):
    if not rows:
        return ["no rows"]
    return [r for r, s in rows.items() if str(s).lower() != "pass"]
