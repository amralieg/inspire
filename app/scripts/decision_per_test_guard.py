import re

from conduct_common import run_cli

DECISION = re.compile(r"\bD-[A-Z0-9]+-[A-Z]?\d+\b")


def violations(text):
    lines = text.splitlines()
    out = []
    for n, l in enumerate(lines, 1):
        m = re.search(r"DECISION-NEEDED:\s*([^.;\n]+)", l)
        if not m:
            continue
        for name in re.split(r"[,\s]+", m.group(1).strip()):
            if name and not any(name in x and DECISION.search(x) and "DECISION-NEEDED" not in x for x in lines):
                out.append((n, f"test {name} has no recorded decision id"))
    return out

if __name__ == "__main__":
    run_cli(violations)
