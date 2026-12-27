import sys


def unrouted_blocks(relays):
    return [f"{r['name']}: BLOCKED on {r['needs']} with no superseding REQ or builder" for r in relays
            if r["state"] == "BLOCKED" and not (r.get("superseded_by") or r.get("builder"))]


if __name__ == "__main__":
    import json
    bad = unrouted_blocks(json.load(open(sys.argv[1], encoding="utf-8")))
    print("\n".join(bad) or "OK")
    sys.exit(1 if bad else 0)
