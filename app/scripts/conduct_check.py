import json
import sys
from datetime import datetime, timedelta

SWEEP_WINDOW = timedelta(minutes=10)
ACT_STATES = {"DONE", "BLOCKED", "STALLED"}


def when(value):
    return datetime.fromisoformat(str(value).replace("Z", "+00:00"))


def sweep_violations(builders, now, window=SWEEP_WINDOW):
    now = when(now)
    out = []
    for b in builders:
        if b.get("state") in ACT_STATES and not b.get("acted_at") and now - when(b["since"]) > window:
            out.append(f"{b['id']}: {b['state']} for over {int(window.total_seconds() // 60)} min with no action")
        if b.get("paused"):
            out.append(f"{b['id']}: paused, a sweep never pauses")
    return out


def due_violations(items, now):
    now = when(now)
    return [f"{i['row']}: due {i['due']} passed with no {i.get('what', 'status')}" for i in items
            if not i.get("done_at") and when(i["due"]) < now]


def merge_violations(branches, now, window=SWEEP_WINDOW):
    now = when(now)
    return [f"{b['id']}: CI clean since {b['ci_clean_at']} and not merged" for b in branches
            if b.get("ci_clean_at") and not b.get("merged") and now - when(b["ci_clean_at"]) > window]


def main(argv):
    data = json.load(open(argv[0], encoding="utf-8"))
    now = data["now"]
    problems = (sweep_violations(data.get("builders", []), now) + due_violations(data.get("due", []), now)
                + merge_violations(data.get("branches", []), now))
    for p in problems:
        print(p)
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
