import re
import sys

STALE = re.compile(r"^\s*(superseded|done)\b", re.I)
WAIT = re.compile(r"\b(WAITING|BLOCKED/WAITING)\b")
ETA = re.compile(r"\bETA\b")


def findings(text):
    out = []
    for n, line in enumerate(text.splitlines(), 1):
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if len(cells) < 7 or not re.match(r"^(REQ|D)-", cells[0]) or cells[3] != "OPEN":
            continue
        ask, recorded = cells[2], cells[6]
        if STALE.match(recorded):
            out.append((n, cells[0], "OPEN while its recorded state says " + recorded.split(":")[0].strip()))
        elif WAIT.search(ask):
            out.append((n, cells[0], "walker is WAITING on the coordinator and the row is still OPEN"))
        elif ETA.search(ask):
            out.append((n, cells[0], "ETA claimed on an OPEN row; write unknown with the missing input"))
    return out


def main(argv):
    path = argv[0] if argv else "app/docs/requirements/ledger.md"
    found = findings(open(path, encoding="utf-8").read())
    for n, rid, why in found:
        print(f"{path}:{n}: {rid}: {why}")
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
