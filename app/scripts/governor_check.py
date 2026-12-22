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


def finish_by_violations(rows, deadline, now):
    out = []
    for r in rows:
        if r.get("state") not in OPEN_STATES:
            continue
        eta = r.get("eta")
        if eta is None:
            out.append(f"{r['id']}: open with no ETA")
        elif eta > deadline:
            out.append(f"{r['id']}: ETA {eta} is after {deadline}")
        elif now > deadline:
            out.append(f"{r['id']}: still open past {deadline}")
    return out


def beat_violations(beats, closes, now, stale_min=30, beat_by=None, close_by=None, need=2):
    out = []
    last = max((b["at"] for b in beats), default=None)
    if last is None or (_t(now) - _t(last)).total_seconds() > stale_min * 60:
        out.append(f"beat stale over {stale_min} min")
    if beat_by and _t(now) >= _t(beat_by) and not any(b["at"] <= beat_by and b["at"] >= beat_by[:11] + "00:00Z" and b.get("builders") for b in beats):
        out.append(f"no beat naming builders by {beat_by}")
    if close_by and _t(now) >= _t(close_by):
        got = [c for c in closes if c.get("kind") == "feature" and c.get("sha") and c.get("at", "9") <= close_by]
        if len(got) < need:
            out.append(f"{len(got)} of {need} features closed with a SHA by {close_by}")
    return out
