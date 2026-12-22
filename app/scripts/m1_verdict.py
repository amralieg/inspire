import datetime

CUTOFF = datetime.time(18, 0)


def next_action(run_state, now):
    if run_state == "INTERNAL_ERROR":
        return "RERUN_SCRATCH"
    if run_state in ("SUCCESS", "FAILED"):
        return "POST_VERDICT"
    return "POST_VERDICT" if now.time() >= CUTOFF else "WAIT"


def verdict(compare_ok, merge_ready):
    if compare_ok and merge_ready:
        return "MERGE"
    return "HOLD"
