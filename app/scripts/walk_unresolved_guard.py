import re

from conduct_common import run_cli


def violations(text):
    return [(n, "walk row left without a PASS or FAIL")
            for n, l in enumerate(text.splitlines(), 1)
            if re.search(r"\bR\d{2}\b", l) and re.search(r"not yet (?:PASS|FAIL|PASS/FAIL)", l, re.I)]

if __name__ == "__main__":
    run_cli(violations)
