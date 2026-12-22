def check(items):
    return [f"{i['name']}: not posted by {i['deadline']}" for i in items
            if not i.get("posted_at") or i["posted_at"] > i["deadline"]]


def main(argv):
    import json
    import sys
    problems = check(json.load(open(argv[0])))
    print("\n".join(problems) or "OK")
    return 1 if problems else 0


if __name__ == "__main__":
    import sys
    sys.exit(main(sys.argv[1:]))
