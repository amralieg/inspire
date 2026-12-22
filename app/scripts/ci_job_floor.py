import json, sys


def short_profiles(active_by_profile, floor=4):
    return sorted(p for p, n in active_by_profile.items() if n < floor)


def main(argv):
    bad = short_profiles(json.load(open(argv[1])), int(argv[2]) if len(argv) > 2 else 4)
    for p in bad:
        print(f"{p}: fewer active CI jobs than the floor")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
