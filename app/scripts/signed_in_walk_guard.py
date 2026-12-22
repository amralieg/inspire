import re

from conduct_common import run_cli


def violations(text):
    return [(n, "R03/R04 walk BLOCKED for a missing signed-in browser; use the managed work profile")
            for n, l in enumerate(text.splitlines(), 1)
            if re.search(r"\bR0[34]\b", l) and re.search(r"\bBLOCKED\b", l)
            and re.search(r"signed-in browser|service principal bearer", l, re.I)]

if __name__ == "__main__":
    run_cli(violations)
