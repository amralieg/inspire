import re

from conduct_common import CLOCK, RUN_ID, flagged, run_cli


def violations(text):
    return [(n, "walk result names no run id") for n, line in enumerate(text.splitlines(), 1)
            if re.search(r"REQ-\d+", line) and re.search(r"\b(?:pass|passes|fail|fails|partial|504)\b", line, re.I) and not RUN_ID.search(line)]

if __name__ == "__main__":
    run_cli(violations)
