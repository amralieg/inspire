from burn_gate import CAP


def check(events):
    return [f"{e['at']}: builder created while burn {e['burn']}/h is over {CAP}/h" for e in events
            if e["action"] == "create_builder" and e["burn"] > CAP]


def main(argv):
    import json
    import sys
    problems = check(json.load(open(argv[0])))
    print("\n".join(problems) or "OK")
    return 1 if problems else 0


if __name__ == "__main__":
    import sys
    sys.exit(main(sys.argv[1:]))
