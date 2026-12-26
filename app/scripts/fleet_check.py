import json
import sys

from beat_check import missing
from stall_check import violations

LIVE_TARGET = 14
BEAT_MINUTES = 30


def fleet_violations(fleet: dict) -> list:
    sessions = fleet.get("sessions") or []
    found = violations(sessions)
    live = sum(1 for s in sessions if s.get("state") in ("WORKING", "IDLE"))
    target = int(fleet.get("target") or LIVE_TARGET)
    if live < target:
        found.append(f"refill {target - live} slots: {live} live of {target}")
    if float(fleet.get("minutes_since_beat") or 0) > BEAT_MINUTES:
        found.append(f"beat overdue: last beat {fleet['minutes_since_beat']:g} min ago, due every {BEAT_MINUTES}")
    found += [f"beat is missing {name}" for name in missing(fleet.get("beat") or "")]
    return found


def main(argv) -> int:
    raw = sys.stdin.read() if len(argv) < 2 else open(argv[1], encoding="utf-8").read()
    found = fleet_violations(json.loads(raw))
    print("\n".join(found))
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
