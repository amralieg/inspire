import json
import sys

IDLE_MINUTES = 15
SILENT_MINUTES = 20


def violations(sessions: list) -> list:
    found = []
    for s in sessions:
        name, state, quiet = s.get("name"), s.get("state"), float(s.get("quiet_minutes") or 0)
        if state in ("DONE", "BLOCKED") and not s.get("closed"):
            found.append(f"{name}: {state} but not closed")
        elif state == "IDLE" and quiet > IDLE_MINUTES:
            found.append(f"{name}: idle {quiet:g} min, hand off and close")
        elif state == "WORKING" and quiet > SILENT_MINUTES:
            found.append(f"{name}: silent {quiet:g} min, stall, relaunch")
    return found


def main(argv) -> int:
    raw = sys.stdin.read() if len(argv) < 2 else open(argv[1], encoding="utf-8").read()
    found = violations(json.loads(raw))
    print("\n".join(found))
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
