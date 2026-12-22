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


def stale_relays(rows, now=None, hours=24):
    now = now or datetime.now(timezone.utc)
    out = []
    for r in rows:
        if r["state"] not in OPEN_STATES or not re.search(r"relay|waiting", r["ask"], re.I):
            continue
        stamp = r["asked"].rstrip("Z")
        try:
            asked = datetime.fromisoformat(stamp if "T" in stamp else stamp + "T00:00").replace(tzinfo=timezone.utc)
        except ValueError:
            continue
        if (now - asked).total_seconds() > hours * 3600:
            out.append((r["id"], "stale_relay"))
    return out


def done_but_in_progress(rows):
    return [(r["id"], "done_but_in_progress") for r in rows if r["state"] == "DONE" and re.match(r"in progress|open|blocked", r["check"], re.I)]


def done_in_progress_lane(rows):
    return [(r["id"], "done_in_progress_lane") for r in rows if r["state"] == "DONE" and re.match(r"in progress|open|blocked", r["lane"], re.I)]


CHECKS = [open_but_done, relay_unowned, ci_without_run, stale_relays, done_but_in_progress, done_in_progress_lane]


def weakened_tests(diff_text):
    out, path, removed, added = [], None, 0, 0
    for line in diff_text.splitlines() + ["+++ b/"]:
        if line.startswith("+++ b/"):
            if path and re.search(r"(^|/)(test_[^/]*\.py|[^/]*\.test\.[mc]?js|[^/]*\.test\.mjs)$", path) and removed > added:
                out.append((path, "weakened_test"))
            path, removed, added = line[6:], 0, 0
        elif re.match(r"-\s*(assert\b|assert\.|expect\()", line):
            removed += 1
        elif re.match(r"\+\s*(assert\b|assert\.|expect\()", line):
            added += 1
    return out


def main(argv):
    if len(argv) > 2 and argv[1] == "--diff":
        with open(argv[2], encoding="utf-8") as f:
            hits = weakened_tests(f.read())
        for path, kind in hits:
            print(f"{path}\t{kind}")
        return 1 if hits else 0
    path = argv[1] if len(argv) > 1 else "app/docs/requirements/ledger.md"
    with open(path, encoding="utf-8") as f:
        rows = parse_ledger(f.read())
    found = [f for check in CHECKS for f in check(rows)]
    for row_id, kind in found:
        print(f"{row_id}\t{kind}")
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
