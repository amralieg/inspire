def check(rows):
    out = []
    for r in rows:
        if not r.get("run"):
            out.append(f"{r['id']}: queued with no run id")
        elif r["state"] == "ended" and not r.get("result_read"):
            out.append(f"{r['id']}: run ended and its result was not read")
    return out


def main(argv):
    import json
    import sys
    problems = check(json.load(open(argv[0])))
    print("\n".join(problems) or "OK")
    return 1 if problems else 0


if __name__ == "__main__":
    import sys
    sys.exit(main(sys.argv[1:]))
