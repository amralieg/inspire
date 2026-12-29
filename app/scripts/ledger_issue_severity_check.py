import pathlib
import re
import sys

SEVERITIES = ("Critical", "High", "Medium", "Low", "Very Low")
ROW = re.compile(r"^\| (REQ-\d+) \|")
LEDGER = pathlib.Path(__file__).resolve().parent.parent / "docs" / "requirements" / "ledger.md"


def issue_rows(text):
    rows = {}
    for line in text.splitlines():
        m = ROW.match(line)
        if m:
            cells = line[2:-2].split(" | ")
            rows[m.group(1)] = cells
    return rows


def severity_failures(text, required=()):
    rows = issue_rows(text)
    out = [f"{req}: ledger row is missing" for req in required if req not in rows]
    for req, cells in rows.items():
        if len(cells) >= 11 and cells[-2] == "issue" and cells[-1] not in SEVERITIES:
            out.append(f"{req}: issue row has severity {cells[-1]!r}")
    for req in required:
        cells = rows.get(req)
        if cells and not (len(cells) >= 11 and cells[-2] == "issue"):
            out.append(f"{req}: row is not an issue row")
    return out


if __name__ == "__main__":
    failures = severity_failures(LEDGER.read_text(encoding="utf-8"), sys.argv[1:])
    print("\n".join(failures))
    sys.exit(1 if failures else 0)
