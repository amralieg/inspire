import json, sys
from datetime import datetime, timezone

STALE_MIN = 30


def _t(value):
    return datetime.fromisoformat(str(value).replace("Z", "+00:00")).astimezone(timezone.utc)


def stale(sessions, now, limit_min=STALE_MIN):
    now = _t(now)
    out = []
    for s in sessions:
        if s.get("status") != "running":
            continue
        idle = (now - _t(s["last_activity"])).total_seconds() / 60
        if idle > limit_min:
            out.append(f"{s['id']}: running with no activity for {int(idle)} min; close it and name its successor")
    return out


def main(argv):
    data = json.load(open(argv[1]))
    bad = stale(data["sessions"], data["now"])
    for b in bad:
        print(b)
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
