def check(s):
    return [f"{s['at']}: {s['live']} live, target {s['target']}, no refill dispatched"
            for _ in [0] if s["live"] < s["target"] and not s["dispatched"]]


def main(argv):
    import json
    problems = check(json.load(open(argv[0])))
    print("\n".join(problems) or "OK")
    return 1 if problems else 0


if __name__ == "__main__":
    import sys
    sys.exit(main(sys.argv[1:]))
