def unattributed_cancels(runs):
    return [f"{r['id']}: cancelled by user with no owner or audit entry" for r in runs
            if r["state"] == "CANCELLED" and not (r.get("owner") or r.get("audit"))]
