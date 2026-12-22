def check(r):
    out = []
    if not r["closed"]:
        out.append(f"{r['session']}: WAITING report not closed")
    if not r.get("next_dispatched"):
        out.append(f"{r['session']}: successor not dispatched")
    return out


def main(argv):
    import json
    problems = check(json.load(open(argv[0])))
    print("\n".join(problems) or "OK")
    return 1 if problems else 0


if __name__ == "__main__":
    import sys
    sys.exit(main(sys.argv[1:]))
