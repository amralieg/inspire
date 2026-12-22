def check(r):
    out = []
    if r["owner"] != r["successor"]:
        out.append(f"owner is {r['owner']}, not successor {r['successor']}")
    if not r["heartbeat_live"]:
        out.append("successor heartbeat not live")
    return out


def main(argv):
    import json
    problems = check(json.load(open(argv[0])))
    print("\n".join(problems) or "OK")
    return 1 if problems else 0


if __name__ == "__main__":
    import sys
    sys.exit(main(sys.argv[1:]))
