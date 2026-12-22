def check(h):
    out = [f"{b}: finished builder still live" for b in h["live_builders"] if b in set(h["finished"])]
    if not h["status_checked"]:
        out.append("status files not checked")
    if len(h["live_builders"]) < h["target"] and not h["refilled"]:
        out.append("below target and not refilled")
    return out


def main(argv):
    import json
    problems = check(json.load(open(argv[0])))
    print("\n".join(problems) or "OK")
    return 1 if problems else 0


if __name__ == "__main__":
    import sys
    sys.exit(main(sys.argv[1:]))
