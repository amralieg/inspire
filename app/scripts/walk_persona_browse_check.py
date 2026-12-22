import sys


def no_browse(data):
    return [f"{data['persona']}: lacks BROWSE on {c}" for c in data["catalogs"] if "BROWSE" not in data["grants"].get(c, [])]


if __name__ == "__main__":
    import json
    bad = no_browse(json.load(open(sys.argv[1], encoding="utf-8")))
    print("\n".join(bad) or "OK")
    sys.exit(1 if bad else 0)
