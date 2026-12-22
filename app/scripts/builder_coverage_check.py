import argparse
import re
import sys

ROW = re.compile(r"^\| (REQ-\d+) \|(.*)$")
OPEN_STATES = {"OPEN", "BUILDING"}
MAX_BUILDERS = 28


def open_rows(ledger_text):
    rows = []
    for line in ledger_text.splitlines():
        m = ROW.match(line)
        if not m:
            continue
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        kind, severity = cells[-2], cells[-1]
        if cells[3] in OPEN_STATES and (kind == "feature" or (kind == "issue" and severity == "High")):
            rows.append(m.group(1))
    return rows


def uncovered(rows, beat_text):
    named = set(re.findall(r"REQ-\d+", beat_text))
    return [r for r in rows if r not in named]


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--ledger", required=True)
    ap.add_argument("--beat", required=True)
    args = ap.parse_args(argv)
    rows = open_rows(open(args.ledger).read())[:MAX_BUILDERS]
    missing = uncovered(rows, open(args.beat).read())
    for r in missing:
        print("%s: open row with no builder named in the beat" % r)
    return 1 if missing else 0


if __name__ == "__main__":
    sys.exit(main())
