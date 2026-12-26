import sys


def bad_reports(reports):
    out = []
    for r in reports:
        if r["kind"] == "DONE" and not (r.get("sha") and r.get("ci")):
            out.append(f"{r['name']}: DONE without sha and CI id")
        if r["kind"] == "MEASURED" and not all(r.get(k) for k in ("n", "median", "p90")):
            out.append(f"{r['name']}: MEASURED without n, median and p90")
    return out


if __name__ == "__main__":
    import json
    bad = bad_reports(json.load(open(sys.argv[1], encoding="utf-8")))
    print("\n".join(bad) or "OK")
    sys.exit(1 if bad else 0)
