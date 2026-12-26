import re

from conduct_common import CLOCK, RUN_ID, flagged, run_cli


def violations(text):
    return [(n, "failed walk row names no dispatched fix") for n, line in enumerate(text.splitlines(), 1)
            if re.search(r"REQ-\d+", line) and re.search(r"\b(?:still 504|fails?|partial)\b", line, re.I)
            and not re.search(r"\b(?:fix\w*|dispatched|re-queued)\b", line, re.I)]

if __name__ == "__main__":
    run_cli(violations)
