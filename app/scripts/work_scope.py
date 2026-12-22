def scope_of(rows):
    open_work = [r["id"] for r in rows if r.get("current") and not r.get("held_back") and r.get("data_quality_flag") == "ok"]
    unchecked = [r["id"] for r in rows if r.get("current") and r.get("data_quality_flag") != "ok"]
    return {"work": open_work, "could_not_be_checked": unchecked}


def wake_now(row):
    return dict(row, snoozed_until=None)
