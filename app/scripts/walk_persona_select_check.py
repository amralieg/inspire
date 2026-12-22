import sys


def no_select(data):
    return [f"{data['persona']}: lacks SELECT on {t}" for t in data["tables"] if "SELECT" not in data["grants"].get(t, [])]


if __name__ == "__main__":
    import json
    bad = no_select(json.load(open(sys.argv[1], encoding="utf-8")))
    print("\n".join(bad) or "OK")
    sys.exit(1 if bad else 0)
