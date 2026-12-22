def refill_plan(finished, live, target):
    remaining = live - len(finished)
    return {"close": list(finished), "dispatch": max(0, target - remaining)}
