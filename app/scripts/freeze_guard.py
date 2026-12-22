import re

from conduct_common import CLOCK, RUN_ID, flagged, run_cli


FREEZE_START = r"BUDGET FREEZE"
FREEZE_END = r"\bUNFREEZE\b"


def violations(text):
    found = flagged(text, FREEZE_START, FREEZE_END, r"\b(?:create|dispatch|spawn)\w*\s+(?:a\s+|new\s+)?(?:builder|lane)")
    inside = False
    for n, line in enumerate(text.splitlines(), 1):
        if re.search(FREEZE_START, line):
            inside = True
        elif re.search(FREEZE_END, line):
            inside = False
        elif inside and re.search(r"\bbeat\b", line, re.I) and not (re.search(r"[\"']?freeze[\"']?\s*[:=]\s*true", line, re.I) and re.search(r"\$\s*\d+(?:\.\d+)?/h", line)):
            found.append((n, "beat line carries no freeze flag and family $/h"))
    return found

if __name__ == "__main__":
    run_cli(violations)
