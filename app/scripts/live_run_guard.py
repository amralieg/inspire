import re

from conduct_common import CLOCK, RUN_ID, flagged, run_cli


def violations(text):
    return [(n, "live claim names no run id") for n, line in enumerate(text.splitlines(), 1)
            if re.search(r"\bw[a-z]+\d\b", line) and re.search(r"\b(?:running|waiting|live)\b", line, re.I)
            and not re.search(r"\bclosed\b", line, re.I) and not RUN_ID.search(line)]

if __name__ == "__main__":
    run_cli(violations)
