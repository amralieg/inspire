import re

from conduct_common import CLOCK, run_cli


def violations(text):
    lines = text.splitlines()
    starts = [(n, CLOCK.search(l).group()) for n, l in enumerate(lines, 1) if re.search(r"\brun (?:start|started|submitted)\b", l, re.I) and CLOCK.search(l)]
    if not starts:
        return []
    first = min(t for _, t in starts)
    return [(n, "revoke happened after the run started")
            for n, l in enumerate(lines, 1) if re.search(r"\brevoke[ds]?\b", l, re.I) and CLOCK.search(l) and CLOCK.search(l).group() > first]

if __name__ == "__main__":
    run_cli(violations)
