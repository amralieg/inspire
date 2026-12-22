import re

from conduct_common import CLOCK, RUN_ID, flagged, run_cli


CANON = "Issue"


def count_issues(text):
    return sum(1 for line in text.splitlines() if any(c.strip().lower() == CANON.lower() for c in line.split("\t")))


def violations(text):
    return [(n, "issue class is not written Issue") for n, line in enumerate(text.splitlines(), 1)
            if any(c.strip().lower() == CANON.lower() and c.strip() != CANON for c in line.split("\t"))]

if __name__ == "__main__":
    run_cli(violations)
