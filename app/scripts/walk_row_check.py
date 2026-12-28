import datetime, re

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
    return row["state"] in OPEN_STATES and age > max_age and re.search(r"not (yet )?(walked|run)\b", row["text"], re.I) is not None


@rule("walk-viewport-pending")
def viewport_pending(row, age, max_age):
    return row["state"] in OPEN_STATES and age > max_age and re.search(r"\bnext\b.*\bat \d{3,4}x\d{3,4}", row["text"]) is not None


@rule("walk-rows-pending")
def rows_pending(row, age, max_age):
    return row["state"] in OPEN_STATES and age > max_age and re.search(r"\bR\d+\b.*\bpending\b", row["text"], re.I) is not None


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
    return row["state"] in OPEN_STATES and age > max_age and re.search(r"first run failed,? compute STARTING", row["text"]) is not None


def unknown_ids(row, known):
    return [i for i in re.findall(r"REQ-[\w-]+", row["text"]) if i != row["id"] and i not in known]


def check(text, today, max_age=1):
    found = []
    known = {row["id"] for row in rows(text)}
    for row in rows(text):
        age = age_days(row, today)
        for name, fn in RULES:
            if fn(row, age, max_age):
                found.append((row["id"], name))
        if row["state"] in OPEN_STATES and age > max_age and re.search(r"\brelay\b", row["text"], re.I) and unknown_ids(row, known):
            found.append((row["id"], "relay-names-id-without-row"))
    return found
