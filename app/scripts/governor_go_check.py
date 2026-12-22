def check(r):
    out = []
    if r["live"] > r["cap"]:
        out.append(f"{r['live']} live, cap {r['cap']}")
    if r["lookup_models"] and set(r["lookup_models"]) != {"haiku"}:
        out.append("lookups not all on Haiku")
    if not r.get("eta_sent"):
        out.append("RC ETA not sent")
    return out


def main(argv):
    import json
    problems = check(json.load(open(argv[0])))
    print("\n".join(problems) or "OK")
    return 1 if problems else 0


if __name__ == "__main__":
    import sys
    sys.exit(main(sys.argv[1:]))
