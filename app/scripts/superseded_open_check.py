import pathlib
import re
import sys

from relay_rows_check import LEDGER, OPEN_STATES, rows

SUPERSEDED = re.compile(r"SUPERSEDED \[duplicate of [^\]]+\]")


def violations(text):
    return [c[0] for c in rows(text) if c[3] in OPEN_STATES and SUPERSEDED.search(" ".join(c[5:7]))]


def main(argv):
    path = pathlib.Path(argv[1]) if len(argv) > 1 else LEDGER
    bad = violations(path.read_text(encoding="utf-8"))
    for req in bad:
        print(f"{req}: superseded duplicate row is still open")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
