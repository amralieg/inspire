def walk_outcomes(results):
    return {
        "done": [r for r, ok in results.items() if ok],
        "send_back": [r for r, ok in results.items() if not ok],
    }


def redispatch_plan(failures):
    return [(r, "opus" if n >= 2 else "sonnet") for r, n in failures.items() if n > 0]
