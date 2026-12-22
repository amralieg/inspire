import sys


def app_missing(data):
    return [f"{p}: lacks READ METADATA on {c}" for p, grants in data["app_grants"].items() for c in data["catalogs"]
            if "READ METADATA" not in grants.get(c, [])]


if __name__ == "__main__":
    import json
    bad = app_missing(json.load(open(sys.argv[1], encoding="utf-8")))
    print("\n".join(bad) or "OK")
    sys.exit(1 if bad else 0)
