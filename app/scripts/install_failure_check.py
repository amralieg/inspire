def check(runs):
    return [f"{r['id']}: install task failed after build success with no cause or next step" for r in runs
            if r["build"] == "SUCCESS" and r["install"] != "SUCCESS" and not (r.get("cause") and r.get("next_step"))]


def main(argv):
    import json
    import sys
    problems = check(json.load(open(argv[0])))
    print("\n".join(problems) or "OK")
    return 1 if problems else 0


if __name__ == "__main__":
    import sys
    sys.exit(main(sys.argv[1:]))
