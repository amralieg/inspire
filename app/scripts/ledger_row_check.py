import re
import sys


def row_states(ledger_text):
    states = {}
    for line in ledger_text.splitlines():
        cells = [c.strip() for c in line.split("|")]
        if len(cells) > 5 and re.fullmatch(r"(REQ|D)-[\w-]+", cells[1]):
            for cell in cells[2:]:
                if cell in ("OPEN", "BUILDING", "LOCAL", "DEV", "DONE", "BLOCKED", "OUT", "SUPERSEDED"):
                    states[cells[1]] = cell
                    break
    return states


def not_done(ledger_text, required):
    states = row_states(ledger_text)
    return [f"{r}: {states.get(r, 'no row')}" for r in required if states.get(r) != "DONE"]


if __name__ == "__main__":
    bad = not_done(open(sys.argv[1], encoding="utf-8").read(), sys.argv[2:])
    print("\n".join(bad) or "OK")
    sys.exit(1 if bad else 0)
