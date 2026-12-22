import sys


def undispatched(events, workspace, since):
    sent = [e for e in events if e["kind"] == "compare" and e["workspace"] == workspace and e["at"] >= since]
    return [] if sent else [f"no compare sent to {workspace} since {since}"]


if __name__ == "__main__":
    import json
    bad = undispatched(json.load(open(sys.argv[1], encoding="utf-8")), sys.argv[2], sys.argv[3])
    print("\n".join(bad) or "OK")
    sys.exit(1 if bad else 0)
