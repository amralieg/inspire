import json, sys


def extra_lines(reply):
    n = len([l for l in reply.splitlines() if l.strip()])
    return [f"reply has {n} lines, send one"] if n != 1 else []


def main(argv):
    data = json.load(open(argv[1]))
    bad = extra_lines(data['reply'])
    for b in bad:
        print(b)
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
