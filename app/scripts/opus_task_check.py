def check(sessions):
    return [f"{s['id']}: Opus session without a gate-failed-twice task" for s in sessions
            if s["model"] == "opus" and s.get("task_tag") != "gate-failed-twice"]


def main(argv):
    import json
    import sys
    problems = check(json.load(open(argv[0])))
    print("\n".join(problems) or "OK")
    return 1 if problems else 0


if __name__ == "__main__":
    import sys
    sys.exit(main(sys.argv[1:]))
