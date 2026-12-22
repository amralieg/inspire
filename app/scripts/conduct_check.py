import json
import sys

SCOUT_MIN_CALLS = 3


def unscouted_batches(events):
    return [
        e["id"]
        for e in events
        if e.get("kind") == "lookup_batch"
        and e.get("calls", 0) >= SCOUT_MIN_CALLS
        and e.get("agent") != "scout"
    ]


CHECKS = {"REQ-0867": unscouted_batches}


def main(path):
    with open(path, encoding="utf-8") as handle:
        events = [json.loads(line) for line in handle if line.strip()]
    failed = 0
    for row, check in CHECKS.items():
        for item in check(events):
            print(f"{row}: {item}")
            failed = 1
    return failed


if __name__ == "__main__":
    sys.exit(main(sys.argv[1]))
