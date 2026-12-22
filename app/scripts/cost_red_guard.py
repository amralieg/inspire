import re

from conduct_common import CLOCK, RUN_ID, flagged, run_cli


def violations(text):
    return flagged(text, r"COST RED", r"burn (?:is )?under|COST GREEN", r"\b(?:create|dispatch|spawn)\w*\s+(?:a\s+|new\s+)?(?:builder|lane)")

if __name__ == "__main__":
    run_cli(violations)
