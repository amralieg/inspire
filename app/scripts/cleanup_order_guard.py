import re

from conduct_common import run_cli


def violations(text):
    lines = text.splitlines()
    reads = [n for n, l in enumerate(lines, 1) if re.search(r"\bread\b", l, re.I) and re.search(r"\bR0[1-4]\b", l)]
    if not reads:
        return []
    last = max(reads)
    return [(n, "cleanup deletes before R01-R04 are read")
            for n, l in enumerate(lines, 1) if n < last and re.search(r"\b(?:delete[sd]?|cleanup)\b", l, re.I)]

if __name__ == "__main__":
    run_cli(violations)
