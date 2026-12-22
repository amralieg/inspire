def check(data):
    return [f"sweep due {t}: no log entry" for t in data["due"] if t not in set(data["logged"])]


def main(argv):
    import json
    problems = check(json.load(open(argv[0])))
    print("\n".join(problems) or "OK")
    return 1 if problems else 0


if __name__ == "__main__":
    import sys
    sys.exit(main(sys.argv[1:]))
