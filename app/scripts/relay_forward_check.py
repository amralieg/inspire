import sys


def unforwarded(relays):
    return [f"{r['name']}: {len(r['blocked'])} BLOCKED items not forwarded" for r in relays if r["blocked"] and not r.get("forwarded_to")]


if __name__ == "__main__":
    import json
    bad = unforwarded(json.load(open(sys.argv[1], encoding="utf-8")))
    print("\n".join(bad) or "OK")
    sys.exit(1 if bad else 0)
