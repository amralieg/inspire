def check(items):
    return [f"{i['id']}: due and neither merged nor given a reason with owner and ETA" for i in items
            if not i["merged"] and not (i.get("reason") and i.get("owner") and i.get("eta"))]


def main(argv):
    import json
    import sys
    problems = check(json.load(open(argv[0])))
    print("\n".join(problems) or "OK")
    return 1 if problems else 0


if __name__ == "__main__":
    import sys
    sys.exit(main(sys.argv[1:]))
