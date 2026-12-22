def check(rows):
    by = {}
    for r in rows:
        if r["class"].upper() == "ISSUE":
            by[r["severity"]] = by.get(r["severity"], 0) + 1
    return by


def main(argv):
    import json
    counts = check(json.load(open(argv[0])))
    print(json.dumps(counts, sort_keys=True))
    return 0


if __name__ == "__main__":
    import sys
    sys.exit(main(sys.argv[1:]))
