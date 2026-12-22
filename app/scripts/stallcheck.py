import sys


LIMIT_MIN = 30


def stalled(builders):
    return [f"{b['name']}: no edit for {b['idle_min']} min, no handover" for b in builders
            if b["idle_min"] > LIMIT_MIN and not b.get("handover") and b["state"] == "RUNNING"]


if __name__ == "__main__":
    import json
    bad = stalled(json.load(open(sys.argv[1], encoding="utf-8")))
    print("\n".join(bad) or "OK")
    sys.exit(1 if bad else 0)
