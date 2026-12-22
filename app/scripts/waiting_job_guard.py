import re

from conduct_common import RUN_ID, run_cli


def violations(text):
    return [(n, "WAITING row names no run id or no waitfor wake")
            for n, l in enumerate(text.splitlines(), 1)
            if re.search(r"\bWAITING\b", l) and re.search(r"\bBLOCKED\b", l)
            and not (RUN_ID.search(l) and re.search(r"waitfor", l, re.I))]

if __name__ == "__main__":
    run_cli(violations)
