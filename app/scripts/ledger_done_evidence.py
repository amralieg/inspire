#!/usr/bin/env python3
import re
import sys

ROW = re.compile(r"^\|\s*(?P<id>(?:REQ|D)-[\w-]+)\s*\|(?P<rest>.*)\|\s*$")
WALK = re.compile(r"walk|walked|screenshot|live", re.I)
SHA = re.compile(r"\b[0-9a-f]{7,40}\b")


def done_without_evidence(text, ids=None):
    bad = []
    for line in text.splitlines():
        m = ROW.match(line)
        if not m or (ids and m.group("id") not in ids):
            continue
        cells = [c.strip() for c in m.group("rest").split("|")]
        if "DONE" not in cells:
            continue
        evidence = " ".join(cells[cells.index("DONE") + 1:])
        if not (WALK.search(evidence) and SHA.search(evidence)):
            bad.append(m.group("id"))
    return bad


def main(argv):
    bad = done_without_evidence(open(argv[1], encoding="utf-8").read(), set(argv[2:]))
    for i in bad:
        print(f"{i}: DONE without a SHA and walk evidence")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
