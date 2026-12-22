import re

from conduct_common import CLOCK, RUN_ID, flagged, run_cli


def violations(text):
    if not re.search(r"dispatch list", text, re.I):
        return []
    return [(n, "dispatch list item has no deadline") for n, line in enumerate(text.splitlines(), 1)
            if re.match(r"\s*(?:[-*]|\d+\.)\s", line) and not CLOCK.search(line)]

if __name__ == "__main__":
    run_cli(violations)
