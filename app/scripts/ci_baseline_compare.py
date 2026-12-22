def check(run):
    if not run.get("baseline"):
        return ["no baseline to compare against: name the baseline run or file"]
    new = sorted(set(run["failures"]) - set(run["baseline"]))
    return [f"new failure: {n}" for n in new]


def main(argv):
    import json
    import sys
    problems = check(json.load(open(argv[0])))
    print("\n".join(problems) or "OK")
    return 1 if problems else 0


if __name__ == "__main__":
    import sys
    sys.exit(main(sys.argv[1:]))
