import re

LINE = re.compile(r"^RC ETA: \d{2}:\d{2}Z / features open \d+/\d+ / Critical \d+ / High \d+ / basis: \S.*$")


def check(texts):
    return [f"entry {n}: missing or malformed RC ETA line" for n, t in enumerate(texts)
            if not any(LINE.match(x.strip()) for x in t.splitlines())]


def main(argv):
    import json
    import sys
    problems = check(json.load(open(argv[0])))
    print("\n".join(problems) or "OK")
    return 1 if problems else 0


if __name__ == "__main__":
    import sys
    sys.exit(main(sys.argv[1:]))
