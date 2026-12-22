def live_report(live, target, closed):
    tail = "none closed" if not closed else f"{len(closed)} closed"
    return f"{live}/{target} live, {tail}"
