import re

from conduct_common import CLOCK, RUN_ID, flagged, run_cli


def violations(text):
    found = []
    for n, line in enumerate(text.splitlines(), 1):
        if re.search(r"\bCI\b", line) and re.search(r"\bcompar", line, re.I):
            if len(re.findall(r"\b[0-9a-f]{8,40}\b", line)) < 2 or not re.search(r"\bnew fail\w*\s+\d+", line, re.I):
                found.append((n, "CI comparison names no both commits and new failure count"))
    return found

if __name__ == "__main__":
    run_cli(violations)
