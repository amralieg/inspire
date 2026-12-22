import sys


def unresolved(shas, merged, quoted_reds):
    return [f"{s}: neither merged nor a quoted red" for s in shas if s not in set(merged) and not quoted_reds.get(s)]


if __name__ == "__main__":
    import json
    data = json.load(open(sys.argv[1], encoding="utf-8"))
    bad = unresolved(data["shas"], data["merged"], data["reds"])
    print("\n".join(bad) or "OK")
    sys.exit(1 if bad else 0)
