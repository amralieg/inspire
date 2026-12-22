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


def builder_lane_violations(builders, rows, want=12):
    by_id = {r["id"]: r for r in rows}
    out = [f"only {len(builders)} builders, need {want}"] if len(builders) < want else []
    for b in builders:
        row = by_id.get(b.get("row"))
        if row is None:
            out.append(f"{b['id']}: no ledger row")
        elif row.get("kind") != "feature" and row.get("severity") not in ("Critical", "High"):
            out.append(f"{b['id']}: row {row['id']} is neither a feature nor Critical or High")
    return out
