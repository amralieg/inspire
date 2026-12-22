import argparse
import csv
import sys


def violations(rows, ceiling=6, burn_cap=16.0):
    found = []
    previous = None
    for when, builders, burn in rows:
        if builders > ceiling:
            found.append(f"{when}: {builders} builders, ceiling is {ceiling}")
        if burn >= burn_cap:
            found.append(f"{when}: burn {burn}/h, cap is under {burn_cap}")
        if previous is not None and previous >= ceiling and builders > previous:
            found.append(f"{when}: refilled from {previous} to {builders} at the ceiling")
        previous = builders
    return found


def main(argv=None):
    p = argparse.ArgumentParser()
    p.add_argument("--samples", required=True)
    p.add_argument("--ceiling", type=int, default=6)
    p.add_argument("--burn-cap", type=float, default=16.0)
    a = p.parse_args(argv)
    with open(a.samples) as f:
        rows = [(r[0], int(r[1]), float(r[2])) for r in csv.reader(f, delimiter="\t") if r]
    found = violations(rows, a.ceiling, a.burn_cap)
    for line in found:
        print(line)
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main())
