def route_walk_cmds(session, row, state, viewports=("desktop", "laptop")):
    if state != "Finished":
        return []
    return [f"node route_walk.mjs --session {session} {row} --viewport {v}" for v in viewports]


def walked_line(rows):
    return f"{sum(1 for r in rows if r.get('walked'))} of {len(rows)} rows walked"


def walk_close_blockers(rows):
    if not rows:
        return ["no rows"]
    return [r for r, s in rows.items() if str(s).lower() != "pass"]


def viewport_gaps(results, required=("desktop", "laptop")):
    return [(r, v) for r, seen in results.items() for v in required if str(seen.get(v, "")).lower() != "pass"]


def cost_status(per_hour, cap):
    if per_hour > cap:
        return "RED"
    return "AMBER" if per_hour > cap * 0.9 else "GREEN"


def live_reply(live, target):
    return f"LIVE {live}/{target}"


def refill_count(live, target):
    return max(0, target - live)
