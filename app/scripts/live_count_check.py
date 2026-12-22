import json, sys


def shortfall(live, target):
    if live >= target:
        return []
    return [f"LIVE {live}/{target}: refill {target - live} builder(s) now"]


def main(argv):
    data = json.load(open(argv[1]))
    bad = shortfall(len(data["live"]), int(data["target"]))
    for b in bad:
        print(b)
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
