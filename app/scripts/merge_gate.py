def merge_decision(ci_result, sha):
    if ci_result == "PASS":
        return {"merge": True, "sha": sha}
    return {"merge": False, "sha": None}
