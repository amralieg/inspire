import re

from conduct_common import CLOCK, RUN_ID, flagged, run_cli


def violations(text):
    found = []
    for block in re.split(r"\n\s*\n", text):
        direct = [l for l in block.splitlines() if re.match(r"\s*lookup\b", l, re.I) and not re.search(r"\bscout\b", l, re.I)]
        if len(direct) >= 3:
            found.append((text[: text.index(block)].count("\n") + 1, "three or more lookups not routed through the scout"))
    return found

if __name__ == "__main__":
    run_cli(violations)
