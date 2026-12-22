def walk_outcomes(results):
    return {
        "done": [r for r, ok in results.items() if ok],
        "send_back": [r for r, ok in results.items() if not ok],
    }
