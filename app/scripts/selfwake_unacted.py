import sys


ACT_STATES = {"DONE", "BLOCKED", "STALLED"}


def unacted(sweep):
    return [f"{b['name']}: {b['state']} with no action" for b in sweep if b["state"] in ACT_STATES and not b.get("action")]


if __name__ == "__main__":
    import json
    bad = unacted(json.load(open(sys.argv[1], encoding="utf-8")))
    print("\n".join(bad) or "OK")
    sys.exit(1 if bad else 0)
