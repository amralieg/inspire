def merge_verdict(new_failures, causes=()):
    if not new_failures:
        return "MERGE"
    why = "; ".join(causes) if causes else f"{len(new_failures)} new CI failures"
    return f"CANNOT MERGE: {why}"
