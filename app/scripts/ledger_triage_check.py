import argparse
import re
import sys

DECISION = re.compile(r"\b(?:Amr|owner|D-[A-Z0-9]+(?:-[A-Z0-9]+)*)\b")


def triage_outs(lines):
    flagged = []
    for number, line in enumerate(lines, 1):
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if len(cells) < 4 or not re.match(r"^(?:REQ|D)-[\w-]+$", cells[0]) or "OUT" not in cells[1:5]:
            continue
        if not DECISION.search(" ".join(cells[1:]).replace(cells[0], "")):
            flagged.append((number, cells[0]))
    return flagged


def main(argv=None):
    parser = argparse.ArgumentParser()
    parser.add_argument("ledger", nargs="?", default="app/docs/requirements/ledger.md")
    args = parser.parse_args(argv)
    with open(args.ledger, encoding="utf-8") as handle:
        flagged = triage_outs(handle.read().splitlines())
    for number, row in flagged:
        print(f"{args.ledger}:{number}: {row} is OUT with no owner decision")
    return 1 if flagged else 0


if __name__ == "__main__":
    sys.exit(main())
