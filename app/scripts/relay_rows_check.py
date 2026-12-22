import pathlib
import re
import sys

LEDGER = pathlib.Path(__file__).resolve().parent.parent / "docs" / "requirements" / "ledger.md"
RELAY = re.compile(r"\b(DONE report|WAITING|partial report)\b|\breport: \"|\bbuilder: \"|\bGovernor \d")
UNWALKED = re.compile(r"ALREADY-DONE|no live walk|Not live-walked", re.IGNORECASE)
HOLD = re.compile(r"^holds until \d\d:\d\dZ", re.IGNORECASE)
OPEN_STATES = {"OPEN", "BUILDING"}
PLACEHOLDER = re.compile(r"<id>")
CONCRETE = re.compile(r"\b[0-9a-f]{7,40}\b|\b[a-z]+\d+[a-z]*\b")


def rows(text):
    for line in text.splitlines():
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if len(cells) >= 7 and re.fullmatch(r"REQ-\d+", cells[0]):
            yield cells


def violations(text):
    found = []
    for cells in rows(text):
        if cells[3] not in OPEN_STATES or not RELAY.search(cells[2]):
            continue
        ask, evidence, check = cells[2], cells[5], cells[6]
        stale = PLACEHOLDER.search(ask) or PLACEHOLDER.search(evidence) or PLACEHOLDER.search(check)
        unwalked = UNWALKED.search(ask) and "LIVE-PASS" not in evidence
        if stale or unwalked or HOLD.search(check) or not CONCRETE.search(check):
            found.append(cells[0])
    return found


def main(argv):
    path = pathlib.Path(argv[1]) if len(argv) > 1 else LEDGER
    bad = violations(path.read_text(encoding="utf-8"))
    for req in bad:
        print(f"{req}: relay row open with no concrete run or dispatch id in its live check")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
