def sweep_actions(builders):
    out = {}
    for name, state in builders.items():
        if state in ("DONE", "BLOCKED"):
            out[name] = "act-" + state.lower()
    return out
