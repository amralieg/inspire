import datetime
import sys

FORMAT = "%Y-%m-%dT%H:%MZ"
OPEN_STATES = ("OPEN", "BUILDING", "LOCAL", "DEV", "BLOCKED")


def _t(text):
    return datetime.datetime.strptime(text, FORMAT)


def feature_done_by(rows, deadline, now):
    if _t(now) < _t(deadline):
        return []
    done = [r for r in rows if r.get("kind") == "feature" and r.get("state") == "DONE" and r.get("done_at", "9") <= deadline]
    return [] if done else [f"no feature DONE by {deadline}"]
