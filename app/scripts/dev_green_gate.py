import json
import sys


def reds(results):
    return sorted(name for name, code in results.items() if code != 0)


if __name__ == "__main__":
    bad = reds(json.load(open(sys.argv[1], encoding="utf-8")))
    print("dev red: " + ", ".join(bad) if bad else "dev green")
    sys.exit(1 if bad else 0)
