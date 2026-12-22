#!/usr/bin/env python3
import argparse, datetime, re, sys

OPEN_STATES = {"OPEN", "BUILDING", "BLOCKED"}
RULES = []


def rule(name):
    def wrap(fn):
        RULES.append((name, fn))
        return fn
    return wrap


def rows(text):
    for line in text.splitlines():
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if len(cells) >= 4 and re.fullmatch(r"REQ-[\w-]+", cells[0]):
            yield {"id": cells[0], "date": cells[1], "text": cells[2], "state": cells[3]}


def age_days(row, today):
    try:
        return (today - datetime.date.fromisoformat(row["date"][:10])).days
    except ValueError:
        return 0


@rule("walk-waiting-past-age")
def waiting_walk(row, age, max_age):
    return row["state"] in OPEN_STATES and re.search(r"\bWAITING\b", row["text"]) is not None and age > max_age


@rule("dispatch-gated-on-runs")
def gated_dispatch(row, age, max_age):
    return row["state"] in OPEN_STATES and age > max_age and re.search(r"gated on", row["text"], re.I) is not None


@rule("cleanup-owed")
def cleanup_owed(row, age, max_age):
    return row["state"] in OPEN_STATES and age > max_age and re.search(r"cleanup (owed|waits)", row["text"], re.I) is not None


@rule("stuck-run-not-cancelled")
def stuck_run(row, age, max_age):
    return row["state"] in OPEN_STATES and age > max_age and re.search(r"stuck", row["text"], re.I) is not None


@rule("walk-teardown-pending")
def teardown_pending(row, age, max_age):
    return row["state"] in OPEN_STATES and age > max_age and re.search(r"then D-33 cleanup|D-33 cleanup", row["text"]) is not None


@rule("walk-rows-not-walked")
def rows_not_walked(row, age, max_age):
    return row["state"] in OPEN_STATES and age > max_age and re.search(r"not (walked|run)\b", row["text"], re.I) is not None


@rule("issue-close-recommended-open")
def issue_close_recommended_open(row, age, max_age):
    return row["state"] in OPEN_STATES and age > max_age and re.search(r"recommend closing", row["text"]) is not None


@rule("installer-wait-open")
def installer_wait_open(row, age, max_age):
    return row["state"] in OPEN_STATES and age > max_age and re.search(r"installer", row["text"]) is not None and re.search(r"WAITING", row["text"]) is not None


@rule("close-issue-awaits-ci")
def close_issue_awaits_ci(row, age, max_age):
    return row["state"] in OPEN_STATES and age > max_age and re.search(r"close the issue when .*CI", row["text"]) is not None


@rule("no-row-walked")
def no_row_walked(row, age, max_age):
    return row["state"] in OPEN_STATES and age > max_age and re.search(r"no REQ-[\w-]+ row walked", row["text"]) is not None


@rule("discover-run-waiting")
def discover_run_waiting(row, age, max_age):
    return row["state"] in OPEN_STATES and age > max_age and re.search(r"WAITING Discover run", row["text"]) is not None


@rule("failed-run-compute-starting")
def failed_run_compute_starting(row, age, max_age):
    return row["state"] in OPEN_STATES and age > max_age and re.search(r"failed", row["text"]) is not None and re.search(r"STARTING", row["text"]) is not None


@rule("relay-id-without-public-row")
def relay_id_without_public_row(row, age, max_age):
    return row["state"] in OPEN_STATES and age > max_age and re.search(r"has no public ledger row", row["text"]) is not None


@rule("unwalked-req-pair")
def unwalked_req_pair(row, age, max_age):
    return row["state"] in OPEN_STATES and age > max_age and re.search(r"REQ-\d+(/\d+)+ not walked", row["text"]) is not None


@rule("walk-row-range-waiting")
def walk_row_range_waiting(row, age, max_age):
    return row["state"] in OPEN_STATES and age > max_age and re.search(r"\bR\d+-R\d+\b", row["text"]) is not None and re.search(r"WAITING", row["text"]) is not None


@rule("walk-waiting-on-generated-app")
def walk_waiting_on_generated_app(row, age, max_age):
    return row["state"] in OPEN_STATES and age > max_age and re.search(r"WAITING on generated App", row["text"]) is not None


def check(text, today, max_age=1):
    found = []
    all_rows = list(rows(text))
    known = {row["id"] for row in all_rows}
    for row in all_rows:
        age = age_days(row, today)
        for name, fn in RULES:
            if fn(row, age, max_age):
                found.append((row["id"], name))
        if row["state"] in OPEN_STATES and age > max_age and any(i not in known for i in re.findall(r"REQ-[A-Z]+\d+-\d+", row["text"])):
            found.append((row["id"], "relay-id-missing-from-ledger"))
    return found


DELETE_LINE = re.compile(r"delete what you created before you report DONE", re.I)


def briefs_missing_delete_line(briefs):
    return [name for name, text in briefs if not DELETE_LINE.search(text)]


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--ledger", required=True)
    ap.add_argument("--today", default=None)
    ap.add_argument("--brief", action="append", default=[])
    ap.add_argument("--max-age-days", type=int, default=1)
    a = ap.parse_args(argv)
    today = datetime.date.fromisoformat(a.today) if a.today else datetime.date.today()
    with open(a.ledger, encoding="utf-8") as fh:
        found = check(fh.read(), today, a.max_age_days)
    for rid, name in found:
        print(f"{rid}\t{name}")
    missing = []
    for path in a.brief:
        with open(path, encoding="utf-8") as fh:
            missing += briefs_missing_delete_line([(path, fh.read())])
    for path in missing:
        print(f"{path}\tbrief-missing-delete-line")
    return 1 if found or missing else 0


if __name__ == "__main__":
    sys.exit(main())
