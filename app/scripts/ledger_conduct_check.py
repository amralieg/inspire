import re
import sys
from datetime import datetime, timezone

OPEN_STATES = {"OPEN", "BUILDING"}


def parse_ledger(text):
    rows = []
    for line in text.splitlines():
        if not line.startswith("| "):
            continue
        cells = [c.strip() for c in line.strip().strip("|").split(" | ")]
        if len(cells) < 7 or not re.match(r"^(REQ-[\w-]+|D-[\w-]+)$", cells[0]):
            continue
        rows.append({"id": cells[0], "asked": cells[1], "ask": cells[2], "state": cells[3], "lane": cells[4], "evidence": cells[5], "check": cells[6]})
    return rows


def open_but_done(rows):
    return [(r["id"], "open_but_done") for r in rows if r["state"] in OPEN_STATES and r["check"].lower().startswith("done")]


def relay_unowned(rows):
    return [(r["id"], "relay_unowned") for r in rows if r["state"] in OPEN_STATES and not r["lane"] and re.search(r"relay|refill|heartbeat|waiting", r["ask"], re.I)]


def ci_without_run(rows):
    return [(r["id"], "ci_without_run") for r in rows if r["state"] in OPEN_STATES and re.search(r"\bCI\b", r["ask"]) and not re.search(r"\d{6,}", " ".join((r["evidence"], r["check"])))]


CHECKS = [open_but_done, relay_unowned, ci_without_run]


def main(argv):
    path = argv[1] if len(argv) > 1 else "app/docs/requirements/ledger.md"
    with open(path, encoding="utf-8") as f:
        rows = parse_ledger(f.read())
    found = [f for check in CHECKS for f in check(rows)]
    for row_id, kind in found:
        print(f"{row_id}\t{kind}")
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
