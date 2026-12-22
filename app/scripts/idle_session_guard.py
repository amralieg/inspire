import re

from conduct_common import CLOCK, RUN_ID, flagged, run_cli


def violations(text):
    found = []
    for n, line in enumerate(text.splitlines(), 1):
        m = re.search(r"\bidle\s+(\d+)\s*min", line, re.I)
        if m and int(m.group(1)) >= 15 and not re.search(r"\b(?:closed|archived|re-dispatched|reused)\b", line, re.I):
            found.append((n, "idle session neither closed nor given new work"))
    return found

if __name__ == "__main__":
    run_cli(violations)
