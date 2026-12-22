import re

from conduct_common import run_cli


def violations(text):
    return [(n, "asks the coordinator to decide with no recommended default")
            for n, l in enumerate(text.splitlines(), 1)
            if re.search(r"\b(?:decide|take over)\b", l, re.I) and re.search(r"asks? (?:the )?coordinator", l, re.I)
            and not re.search(r"\b(?:recommended|default)\b", l, re.I)]

if __name__ == "__main__":
    run_cli(violations)
