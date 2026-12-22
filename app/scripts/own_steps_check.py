REQUIRED = ("economic impact", "brand perception", "external factors")


def check(plan):
    have = [s.lower() for s in plan["own_steps"]]
    return [f"own step missing: {r}" for r in REQUIRED if r not in have]


def main(argv):
    import json
    problems = check(json.load(open(argv[0])))
    print("\n".join(problems) or "OK")
    return 1 if problems else 0


if __name__ == "__main__":
    import sys
    sys.exit(main(sys.argv[1:]))
