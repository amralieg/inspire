import re

from conduct_common import run_cli


def violations(text):
    return [(n, "walk row run off the serverless walk runner")
            for n, l in enumerate(text.splitlines(), 1)
            if re.search(r"\bREQ-\d+|\bI\d{2}\b", l) and re.search(r"Arclet browser|no renderer|PAT bearer", l, re.I)
            and not re.search(r"\bwalk runner\b|\bre-?dispatch", l, re.I)]

if __name__ == "__main__":
    run_cli(violations)
