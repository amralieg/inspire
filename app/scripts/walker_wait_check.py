import sys


LIMIT_MIN = 15


def undecided_waits(data):
    return [f"{w['name']}: waiting {w['minutes']} min on {w['run']}, no continue or takeover decision" for w in data
            if w["state"] == "WAITING" and w["minutes"] > LIMIT_MIN and not w.get("decision")]


if __name__ == "__main__":
    import json
    bad = undecided_waits(json.load(open(sys.argv[1], encoding="utf-8")))
    print("\n".join(bad) or "OK")
    sys.exit(1 if bad else 0)
