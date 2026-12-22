from lookup_router import BATCH_MIN

LOOKUPS = {"Grep", "Read", "Glob", "Bash"}


def check(tools):
    out, run = [], 0
    for n, t in enumerate(list(tools) + ["Agent"]):
        if t in LOOKUPS:
            run += 1
            continue
        if run >= BATCH_MIN:
            out.append(f"calls {n - run}-{n - 1}: {run} lookups in a row without the scout")
        run = 0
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
