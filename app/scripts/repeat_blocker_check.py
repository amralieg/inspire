import sys


def repeats(reports):
    seen, out = {}, []
    for r in reports:
        seen[r["signature"]] = seen.get(r["signature"], 0) + 1
        if seen[r["signature"]] == 2 and not r.get("escalated"):
            out.append(f"{r['signature']}: second repro not escalated")
    return out


if __name__ == "__main__":
    import json
    bad = repeats(json.load(open(sys.argv[1], encoding="utf-8")))
    print("\n".join(bad) or "OK")
    sys.exit(1 if bad else 0)
