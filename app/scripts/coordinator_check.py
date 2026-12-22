import re
import sys

GREEN_SIGNALS = {"new=0", "ci=pass"}


def read_records(path):
    with open(path, encoding="utf-8") as f:
        return [line.rstrip("\n").split("\t") for line in f if line.strip()]


def green_unmerged(records):
    return [(r[0], "green_not_merged") for r in records if len(r) >= 2 and r[1] in GREEN_SIGNALS and (len(r) < 3 or not r[2])]


WALK_CAP = 6


def walk_cap(records):
    live = [r for r in records if len(r) >= 2 and r[1] == "live"]
    return [("walks", f"live_walks={len(live)}_over_{WALK_CAP}")] if len(live) > WALK_CAP else []


CHECKS = {"green_unmerged": green_unmerged, "walk_cap": walk_cap}


def main(argv):
    hits = CHECKS[argv[1]](read_records(argv[2]))
    for key, kind in hits:
        print(f"{key}\t{kind}")
    return 1 if hits else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
