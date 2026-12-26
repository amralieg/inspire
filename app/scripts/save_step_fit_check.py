def check(measures):
    return [f"{m['viewport']}: save step body {m['scroll_height']} exceeds the {m['client_height']} available" for m in measures
            if m["scroll_height"] > m["client_height"]]


def main(argv):
    import json
    problems = check(json.load(open(argv[0])))
    print("\n".join(problems) or "OK")
    return 1 if problems else 0


if __name__ == "__main__":
    import sys
    sys.exit(main(sys.argv[1:]))
