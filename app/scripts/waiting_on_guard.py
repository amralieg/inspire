import re

from conduct_common import CLOCK, RUN_ID, flagged, run_cli


def violations(text):
    return [(n, "waiting line names no run it waits on") for n, line in enumerate(text.splitlines(), 1)
            if re.search(r"\bwaiting\b", line, re.I) and not re.search(r"\b(?:on|until|when|for)\b[^.]*\b\d{8,}\b", line, re.I)]

if __name__ == "__main__":
    run_cli(violations)
