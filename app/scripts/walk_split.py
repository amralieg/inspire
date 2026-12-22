def split(walks, profiles):
    out = {p: [] for p in profiles}
    for i, w in enumerate(walks):
        out[profiles[i % len(profiles)]].append(w)
    return out
