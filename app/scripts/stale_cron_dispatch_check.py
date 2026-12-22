def check(f):
    return [f"{f['coordinator']} dispatched on a stale cron fire; owner is {f['owner']}"
            for _ in [0] if f["coordinator"] != f["owner"] and f["dispatched"]]


def main(argv):
    import json
    problems = check(json.load(open(argv[0])))
    print("\n".join(problems) or "OK")
    return 1 if problems else 0


if __name__ == "__main__":
    import sys
    sys.exit(main(sys.argv[1:]))
