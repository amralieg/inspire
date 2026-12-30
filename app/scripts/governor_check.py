#!/usr/bin/env python3
import datetime
import json
import sys


def fleet(d):
    live = [b for b in d.get("builders", []) if b.get("live", True)]
    out = []
    for b in live:
        if b.get("kind") != "feature" and b.get("severity") not in ("Critical", "High"):
            out.append(f"{b['id']} on a row that is neither a feature nor Critical/High")
        if b.get("model") != "sonnet":
            out.append(f"{b['id']} is not Sonnet")
        if "parent" in d and b.get("parent") != d["parent"]:
            out.append(f"{b['id']} is not a visible child of session {d['parent']}")
    return out


def finish_by(d):
    open_rows = [r for r in d.get("rows", []) if r["state"] not in ("DONE", "OUT", "SUPERSEDED")]
    out = [f"ETA unknown with {len(open_rows)} open rows"] if open_rows and d.get("eta") is None else []
    if open_rows and d["now"] > d["deadline"]:
        out += [f"{r['id']} open past {d['deadline']}" for r in open_rows]
    return out


def beat_check(d):
    out = [f"beat {d['now'] - d['last_beat']} min stale"] if d["now"] - d["last_beat"] > d.get("max_age", 20) else []
    if not d.get("beat_builders"):
        out.append("beat names no builders")
    closes = [c for c in d.get("closes", []) if c.get("sha") and c.get("on_dev")]
    if d["now"] >= d["close_deadline"] and len(closes) < 2:
        out.append(f"{len(closes)} of 2 closes with a SHA on dev")
    return out


def spend_rate(d):
    budget = d.get("budget", 30000)
    if d.get("total") is not None and d["total"] > budget:
        return [f"spend ${d['total']} is over the ${budget} budget"]
    rate = d["usd"] / d["hours"]
    if rate > d.get("share", 26):
        return [f"spend ${rate:.0f}/h is over the ${d.get('share', 26)}/h share"]
    return [f"spend ${rate:.0f}/h is under the ${d.get('floor', 21)}/h floor"] if rate < d.get("floor", 21) else []


def sweep_coverage(d):
    return [f"{b}: live builder missing from the sweep" for b in d["live"] if b not in set(d["swept"])]


FORMAT = "%Y-%m-%dT%H:%MZ"


def _t(text):
    return datetime.datetime.strptime(text, FORMAT)


def feature_done_by(rows, deadline, now):
    if _t(now) < _t(deadline):
        return []
    done = [r for r in rows if r.get("kind") == "feature" and r.get("state") == "DONE" and r.get("done_at", "9") <= deadline]
    return [] if done else [f"no feature DONE by {deadline}"]


def violations(g):
    return ([f"REQ-1068 {v}" for v in fleet(g["fleet"])] if "fleet" in g else []) \
        + ([f"REQ-1069 {v}" for v in finish_by(g["finish"])] if "finish" in g else []) \
        + ([f"REQ-1070 {v}" for v in sweep_coverage(g["sweep"])] if "sweep" in g else []) \
        + ([f"REQ-1067 {v}" for v in spend_rate(g["spend"])] if "spend" in g else []) \
        + ([f"REQ-1062 {v}" for v in feature_done_by(g["feature"]["rows"], g["feature"]["deadline"], g["feature"]["now"])] if "feature" in g else []) \
        + ([f"REQ-1076 {v}" for v in beat_check(g["beat"])] if "beat" in g else [])


def main(argv):
    bad = violations(json.load(open(argv[0])))
    print("\n".join(bad))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
