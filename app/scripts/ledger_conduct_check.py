import re
from datetime import datetime, timedelta, timezone

from conduct_common import sha
from ledger_publish import SEVERITIES

LIVE_FLOOR = 14
IDLE_LIMIT_MIN = 15


def live_sessions(count, floor=LIVE_FLOOR):
    return [f"live sessions {count} below the required {floor}"] if count < floor else []


def rows(text):
    return [[c.strip() for c in l.strip().strip("|").split("|")] for l in text.splitlines() if l.startswith("| REQ-")]


def superseded_still_live(text):
    return [r[0] for r in rows(text) if "Superseded:" in " ".join(r) and r[3] in ("BUILDING", "OPEN")]


def superseded_without_commit(text):
    return [r[0] for r in rows(text) if "Superseded:" in " ".join(r) and not re.search(r"verified on dev\b", " ".join(r))]


def superseded_without_result(text):
    return [r[0] for r in rows(text) if "Superseded:" in " ".join(r) and not re.search(r"result \S+", " ".join(r))]


def done_without_evidence(text):
    return [r[0] for r in rows(text) if r[3] == "DONE" and not re.search(sha() + r"|run \d+|walk\w+", " ".join(r[4:]))]


def relay_without_coordinator(text):
    return [r[0] for r in rows(text) if "relayed to" in r[2] and not re.search(r"relayed to C\d+", r[2])]


def waiting_report_left_open(text):
    return [r[0] for r in rows(text) if "WAITING" in r[2] and r[3] == "OPEN"]


def waiting_without_next_lane(text):
    return [r[0] for r in rows(text) if "WAITING" in r[2] and "(next)" not in r[4]]


def done_report_left_open(text):
    return [r[0] for r in rows(text) if r[2].find("DONE") >= 0 and r[3] == "OPEN"]


def waiting_without_acceptance(text):
    return [r[0] for r in rows(text) if "WAITING" in r[2] and len(r) > 6 and not r[6]]


def already_done_without_walk(text):
    return [r[0] for r in rows(text) if "ALREADY-DONE" in r[2] and "walked" not in r[6]]


def already_done_without_commit(text):
    return [r[0] for r in rows(text) if "ALREADY-DONE" in r[2] and not re.search(sha(9), r[5])]


def merged_without_sha(text):
    return [r[0] for r in rows(text) if re.search(r"merged dev(?! " + sha() + ")", " ".join(r))]


def builder_done_without_sha(text):
    return [r[0] for r in rows(text) if re.search(r"\(builder \w+\) DONE(?! " + sha() + ")", " ".join(r))]


def conditional_merge_without_count(text):
    return [r[0] for r in rows(text) if re.search(r"merge .* if \S+ shows new=0", " ".join(r)) and not re.search(r"\bnew \d+\b", " ".join(r))]


def suite_report_without_fix(text):
    out = []
    for r in rows(text):
        line = " ".join(r)
        if re.search(r"\d+ (?:failed|failures)|\d+ failure", line) and not re.search(r"SUPERSEDED|\bOUT\b|" + sha(9) + r".*(?:SUCCESS|PASS)|DONE \[", line):
            out.append(r[0])
    return out


def harness_fix_without_test(text):
    return [r[0] for r in rows(text) if re.search(r"walk measurement fault|harness-only|selector fixed", " ".join(r)) and not re.search(r"fail-first test \S+|\b\d+/\d+\b", " ".join(r))]


def cherry_pick_without_sha(text):
    return [r[0] for r in rows(text) if "cherry-picked" in " ".join(r) and not re.search(sha(9), " ".join(r))]


def merge_report_without_review(text):
    return [r[0] for r in rows(text) if re.search(r"Merge to dev " + sha(), " ".join(r)) and not re.search(r"APPROVE", " ".join(r))]


def readiness_rerun_without_fix(text):
    out = []
    for r in rows(text):
        line = " ".join(r)
        again = re.search(r"readiness was started (\d+) times", line)
        if again and int(again.group(1)) >= 3 and not re.search(sha(9) + r"|fix builder \w+ (?:sent|started)|SUPERSEDED", line):
            out.append(r[0])
    return out


def changes_review_without_followup(text):
    return [r[0] for r in rows(text) if "CHANGES" in " ".join(r) and not re.search(r"re-review|resolved|fixed in " + sha(), " ".join(r))]


def done_report_without_sha_or_ci(text):
    out = []
    for r in rows(text):
        line = " ".join(r)
        for m in re.finditer(r"\b[a-z][a-z0-9]+ DONE (?!R\d)(\S+)([^;|]*)", line):
            if not re.fullmatch(sha(), m.group(1)) or (re.search(r"reds|flakes", m.group(2)) and not re.search(r"re-run CI|CI re-run", m.group(2))):
                out.append(r[0])
                break
    return out


def walk_pass_without_both_viewports(text):
    return [r[0] for r in rows(text) if re.search(r"\bwalk\w* DONE.*PASS|\bW\d+\S* PASS", " ".join(r)) and not ("1440x900" in " ".join(r) and "1280x800" in " ".join(r))]


OUT_CITE = re.compile(r"\bD-[A-Z]*[0-9][\w-]*|Amr (?:decision|directive|said|asked)|[Ss]uperseded by REQ-\d+|\bREQ-\d+ DONE")


def out_without_cited_reason(text):
    return [r[0] for r in rows(text) if len(r) > 3 and re.match(r"OUT\b", r[3]) and not OUT_CITE.search(" ".join(r[3:]).replace("D-C154-3", ""))]


def open_past_deadline(text, now=None):
    now = now or datetime.now(timezone.utc)
    out = []
    for r in rows(text):
        m = re.search(r"\b([01]\d|2[0-3]):([0-5]\d)Z\b", r[2])
        if not m or r[3] != "OPEN":
            continue
        try:
            base = datetime.strptime(r[1], "%Y-%m-%dT%H:%MZ").replace(tzinfo=timezone.utc)
        except ValueError:
            continue
        due = base.replace(hour=int(m.group(1)), minute=int(m.group(2)))
        due = due if due >= base else due + timedelta(days=1)
        if due < now:
            out.append(r[0])
    return out


def issue_without_valid_severity(text):
    return [f"{r[0]}: issue row has severity {r[-1]!r}" for r in rows(text) if len(r) >= 11 and r[-2] == "issue" and r[-1] not in SEVERITIES]


CHECKS = (issue_without_valid_severity, superseded_still_live, superseded_without_commit, superseded_without_result, done_without_evidence, relay_without_coordinator, waiting_report_left_open, waiting_without_next_lane, done_report_left_open, waiting_without_acceptance, already_done_without_walk, already_done_without_commit, merged_without_sha, builder_done_without_sha, conditional_merge_without_count, suite_report_without_fix, harness_fix_without_test, cherry_pick_without_sha, merge_report_without_review, readiness_rerun_without_fix, changes_review_without_followup, done_report_without_sha_or_ci, walk_pass_without_both_viewports, out_without_cited_reason, open_past_deadline)
