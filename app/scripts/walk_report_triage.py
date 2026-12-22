import sys


def unaddressed(items):
    return [f"{i['name']}: {i['result']} with no fix dispatched or duplicate-of" for i in items
            if i["result"] in ("FAILED", "RED", "CHANGES") and not (i.get("fix") or i.get("duplicate_of"))]


if __name__ == "__main__":
    import json
    bad = unaddressed(json.load(open(sys.argv[1], encoding="utf-8")))
    print("\n".join(bad) or "OK")
    sys.exit(1 if bad else 0)
