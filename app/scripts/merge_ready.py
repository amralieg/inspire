def merge_ready(branches, ci_clean):
    return sorted(b for b in branches if ci_clean.get(b) is True)
