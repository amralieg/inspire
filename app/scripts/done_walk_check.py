import argparse
import re
import sys
from pathlib import Path

WALK = re.compile(r"LIVE-PASS|walked live|live-walked", re.IGNORECASE)
BROWSER = re.compile(r"browser|chrome|playwright|cdp", re.IGNORECASE)
GENERATED_APP = re.compile(r"generated app", re.IGNORECASE)


def rows(text):
    for line in text.splitlines():
        if line.startswith("| REQ-"):
            cells = [c.strip() for c in line.split("|")]
            if len(cells) > 5:
                yield cells[1], cells[4], line


def violations(text, base=None):
    old = {r: line for r, _, line in rows(base)} if base is not None else None
    out = []
    for req, state, line in rows(text):
        if state != "DONE" or (old is not None and old.get(req) == line):
            continue
        if not WALK.search(line):
            out.append(f"{req} DONE without live-walk evidence")
        elif GENERATED_APP.search(line) and not BROWSER.search(line):
            out.append(f"{req} generated-App row DONE without a browser walk record")
    return out


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("ledger")
    ap.add_argument("--base")
    a = ap.parse_args(argv)
    base = Path(a.base).read_text() if a.base else None
    found = violations(Path(a.ledger).read_text(), base)
    for line in found:
        print(f"LIVE-WALK VIOLATION: {line}")
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main())
