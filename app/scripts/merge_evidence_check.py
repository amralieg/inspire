#!/usr/bin/env python3
import re
import subprocess
import sys

JUDGED = re.compile(r"judged\s+not\s+caused|not\s+caused\s+by", re.I)
RUN_ID = re.compile(r"\b(?:run|CI)\s*#?\s*<?[A-Za-z0-9_-]*\d[A-Za-z0-9_-]*>?", re.I)
TEST_LINE = re.compile(r"(?:\btest_\w+|\.test\.\w+|:\d+\b)")
BAR = re.compile(r"\b3000\s*ms\b", re.I)
MOVED = re.compile(r"\b(?:raise[ds]?|move[ds]?|relax(?:ed)?|loosen(?:ed)?|bump(?:ed)?)\b", re.I)


def violations(message):
    out = []
    if JUDGED.search(message) and not (RUN_ID.search(message) and TEST_LINE.search(message)):
        out.append("merged on 'not caused' without a dev CI run id and the failing test line")
    if BAR.search(message) and MOVED.search(message):
        out.append("moves the 3000 ms bar")
    return out


def main(argv):
    base = argv[1] if len(argv) > 1 else "origin/dev"
    log = subprocess.run(["git", "log", "--merges", "--format=%H%x00%B%x01", f"{base}..HEAD"], capture_output=True, text=True, check=True).stdout
    bad = 0
    for entry in filter(None, log.split("\x01")):
        sha, _, message = entry.strip().partition("\x00")
        for v in violations(message):
            print(f"{sha[:9]}: {v}")
            bad += 1
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
