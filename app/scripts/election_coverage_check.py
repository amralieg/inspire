import json, sys


def gaps(tables, fks):
    cat = {t["name"]: t.get("category", "") for t in tables}
    kept = {t["name"] for t in tables if t.get("primary") or t.get("context")}
    out = [f"{n}: silently dropped" for n in sorted(cat) if n not in kept and not any(t["name"] == n and t.get("reason") for t in tables)]
    adj = {}
    for a, b in fks:
        adj.setdefault(a, set()).add(b)
        adj.setdefault(b, set()).add(a)
    primary = {t["name"] for t in tables if t.get("primary") and cat[t["name"]] == "TRANSACTIONAL"}
    seen, stack = set(primary), list(primary)
    while stack:
        for n in adj.get(stack.pop(), ()):
            if n not in seen:
                seen.add(n)
                stack.append(n)
    for t in tables:
        if cat[t["name"]] in ("MASTER", "REFERENCE") and t["name"] in seen and not t.get("context") and not t.get("primary"):
            if f"{t['name']}: silently dropped" not in out:
                out.append(f"{t['name']}: reachable master not carried as context")
    return out


def main(argv):
    d = json.load(open(argv[1]))
    bad = gaps(d["tables"], d["fks"])
    for b in bad:
        print(b)
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
