def sweep_actions(builders):
    out = {}
    for name, state in builders.items():
        if state in ("DONE", "BLOCKED"):
            out[name] = "act-" + state.lower()
    return out


def never_pause(actions):
    return {k: v for k, v in actions.items() if v != "pause"}


def stalled(last_activity, now, limit):
    return sorted(k for k, t in last_activity.items() if now - t > limit)
