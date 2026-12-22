import datetime


def missing_from_asks(items, asks_text):
    return [i for i in items if i.lower() not in asks_text.lower()]


def deadline_breach(deadline, now, run_ids, profiles):
    if now <= deadline or run_ids:
        return None
    return "split the walks across two profiles" if len(set(profiles)) < 2 else "run ids missing past the deadline"
