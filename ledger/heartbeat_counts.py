"""Counts for the 15-minute heartbeat, read from requirements_ledger.md.

A REQ row is a bug when its ask reports a defect (a walk finding, or wording that says something is wrong);
otherwise it is a feature. Done means state DONE (on dev, tests pass, walked live). OUT rows are left out.
"""
import re
import sys
from collections import Counter

LEDGER = "<MAC_HOME>/claude/inspire/requirements_ledger.md"
BUG = re.compile(r"walk finding|\bbug|broken|\bfail|not work|does not|doesn't|do not see|don't see|wrong|missing|"
                 r"error|crash|stuck|slow|regress|no longer|cannot|can't|blank|empty|lost|dropped", re.I)


def rows():
    for line in open(LEDGER, encoding="utf-8"):
        if line.startswith("| REQ-"):
            cells = [c.strip() for c in line.split("|")]
            if len(cells) > 4:
                yield cells[1], cells[3], (cells[4].split() or ["?"])[0]


def main():
    tally = {"feature": Counter(), "bug": Counter()}
    for _, ask, state in rows():
        if state == "OUT":
            continue
        tally["bug" if BUG.search(ask) else "feature"][state] += 1
    for kind, c in tally.items():
        total = sum(c.values())
        print(f"{kind}: {c['DONE']} of {total} done; " + ", ".join(f"{k} {v}" for k, v in sorted(c.items())))
    return 0


if __name__ == "__main__":
    sys.exit(main())
