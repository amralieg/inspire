import json
import sys

STEPS = ("discover", "use_case", "build_app", "open_app", "agent_answers")


def journey_problems(results):
    out = []
    for step in STEPS:
        state = str((results or {}).get(step, "")).lower()
        if not state:
            out.append(f"{step}: missing")
        elif state != "pass":
            out.append(f"{step}: {state}")
    return out


def main(argv):
    results = json.load(open(argv[1])) if len(argv) > 1 else json.load(sys.stdin)
    problems = journey_problems(results)
    for line in problems:
        print(line)
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
