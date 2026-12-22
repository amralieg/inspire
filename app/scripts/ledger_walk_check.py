import re
import sys

WALKED = re.compile(r"walk|PASS|walked", re.IGNORECASE)


def unwalked_rows(text):
    flagged = []
    for line in text.splitlines():
        if not line.startswith("| REQ-"):
            continue
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if "DONE" not in cells[:6]:
            continue
        if not WALKED.search(line):
            flagged.append(cells[0])
    return flagged


def main(path):
    with open(path, encoding="utf-8") as handle:
        flagged = unwalked_rows(handle.read())
    for row in flagged:
        print(f"{row}: DONE with no live-walk evidence")
    return 1 if flagged else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else "app/docs/requirements/ledger.md"))
