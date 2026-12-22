import json
import sys

TARGET = 14
IDLE_S = 480
FINISHED = {"DONE", "BLOCKED", "FAILED", "SUPERSEDED"}


def findings(sessions, target=TARGET, idle_s=IDLE_S):
    out = []
    live = 0
    for s in sessions:
        if s.get("state", "").upper() in FINISHED:
            out.append((s["id"], "finished but still open; archive it and refill"))
        elif s.get("idle_s", 0) > idle_s:
            out.append((s["id"], "idle %d s; hand off, close and refill" % s["idle_s"]))
        else:
            live += 1
    if live < target:
        out.append(("fleet", "%d live of %d; refill %d" % (live, target, target - live)))
    return out


def main(argv):
    if not argv:
        print("usage: refill_check.py sessions.json [target]", file=sys.stderr)
        return 2
    found = findings(json.load(open(argv[0])), int(argv[1]) if len(argv) > 1 else TARGET)
    for who, why in found:
        print(f"{who}: {why}")
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
