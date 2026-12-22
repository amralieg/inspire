def next_briefs(briefs, dispatched, slots):
    queued = [b for b in briefs if b not in set(dispatched)]
    return queued[:max(0, slots)]
