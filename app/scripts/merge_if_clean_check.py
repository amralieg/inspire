def check(items):
    out = []
    for i in items:
        if i["new_failures"] == 0 and not i["merged"]:
            out.append(f"{i['id']}: CI shows new=0 but not merged")
        if i["new_failures"] > 0 and i["merged"] and not i.get("explained"):
            out.append(f"{i['id']}: merged with {i['new_failures']} new failures and no explanation")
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
