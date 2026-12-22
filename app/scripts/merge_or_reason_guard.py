import re

from conduct_common import CLOCK, RUN_ID, flagged, run_cli


def violations(text):
    found = []
    for n, line in enumerate(text.splitlines(), 1):
        if re.search(r"\bcannot merge\b", line, re.I) and not (re.search(r"\bCI new \d+\b", line, re.I) and CLOCK.search(line)):
            found.append((n, "cannot-merge line gives no CI cause count and ETA"))
    return found

if __name__ == "__main__":
    run_cli(violations)
