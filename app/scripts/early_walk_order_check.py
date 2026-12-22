def check(rel):
    out = []
    if rel["walk_started"] and not rel["candidate_installed"]:
        out.append("walk started before the gated candidate was installed on the scratch Apps")
    if rel["published"] and not (rel["suites_green"] and rel["walk_passed"]):
        out.append("pre-release published before suites were green and the walk passed")
    return out


def main(argv):
    import json
    problems = check(json.load(open(argv[0])))
    print("\n".join(problems) or "OK")
    return 1 if problems else 0


if __name__ == "__main__":
    import sys
    sys.exit(main(sys.argv[1:]))
