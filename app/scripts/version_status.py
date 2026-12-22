def version_status(asked, built, published, warnings):
    missing = [o for o in asked if o not in set(built)]
    if any(o in ("app", "dashboard") for o in asked) and not published:
        return {"status": "failed", "missing": missing}
    if missing:
        return {"status": "incomplete", "missing": missing, "next_step": f"build {', '.join(missing)}"}
    return {"status": "ready_with_warnings" if warnings else "ready", "missing": []}
