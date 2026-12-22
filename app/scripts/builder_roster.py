import json, sys


def violations(open_rows, builders, beat, cap=28):
    out = []
    owned = {b["row"]: b["title"] for b in builders}
    for row in open_rows[:cap]:
        if row not in owned:
            out.append(f"{row}: no builder")
        elif owned[row] not in beat:
            out.append(f"{row}: builder not named in the beat")
    return out


def main(argv):
    d = json.load(open(argv[1]))
    bad = violations(d["open_rows"], d["builders"], d["beat"])
    for v in bad:
        print(v)
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
