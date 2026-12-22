def walk_due_status(owner, due, now):
    if not owner:
        return "NO OWNER"
    return "OVERDUE" if now > due else "ON TRACK"
