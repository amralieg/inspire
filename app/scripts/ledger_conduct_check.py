import re
import sys
from datetime import datetime, timedelta, timezone

STALE = re.compile(r"^\s*(superseded|done)\b", re.I)
WAIT = re.compile(r"\b(WAITING|BLOCKED/WAITING)\b")
ETA = re.compile(r"\bETA\b")
DEADLINE = re.compile(r"\b([01]\d|2[0-3]):([0-5]\d)Z\b")


def deadline(asked, ask):
    m = DEADLINE.search(ask)
    if not m:
        return None
    try:
        base = datetime.strptime(asked, "%Y-%m-%dT%H:%MZ").replace(tzinfo=timezone.utc)
    except ValueError:
        return None
    due = base.replace(hour=int(m.group(1)), minute=int(m.group(2)))
    return due if due >= base else due + timedelta(days=1)


def findings(text, now=None):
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
        elif now and (due := deadline(cells[1], ask)) and due < now:
            out.append((n, cells[0], "OPEN past its " + due.strftime("%H:%MZ") + " deadline; report DONE or BLOCKED with the reason"))
        elif ETA.search(ask):
            out.append((n, cells[0], "ETA claimed on an OPEN row; write unknown with the missing input"))
    return out


def main(argv):
    path = argv[0] if argv else "app/docs/requirements/ledger.md"
    found = findings(open(path, encoding="utf-8").read(), datetime.now(timezone.utc))
    for n, rid, why in found:
        print(f"{path}:{n}: {rid}: {why}")
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
