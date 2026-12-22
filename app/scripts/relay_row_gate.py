#!/usr/bin/env python3
import re
import sys
from pathlib import Path

RULES = {}


def rule(rid):
    def add(fn):
        RULES[rid] = fn
        return fn
    return add


def parse(text):
    out = []
    for line in text.splitlines():
        cells = [c.strip() for c in line.split("|")[1:-1]]
        if len(cells) > 5 and re.fullmatch(r"REQ-\d+", cells[0]):
            out.append({"id": cells[0], "title": cells[2], "state": cells[3], "rest": " ".join(cells[4:])})
    return out


@rule("REQ-1298")
def open_while_running(r):
    """a walk row waiting on a run is not OPEN while the run is in progress"""
    return 'WAITING' in r['title'] and r['state'] == 'OPEN' and 'In Progress' in r['rest']


@rule("REQ-1331")
def open_after_relay_done(r):
    """a relayed fix row is not OPEN once the relay is Done"""
    return 'relay' in r['title'].lower() and r['state'] == 'OPEN' and 'Done' in r['rest']


@rule("REQ-1335")
def governor_relay_open(r):
    """a governor relay row in progress is not OPEN"""
    return r['title'].startswith('Governor') and r['state'] == 'OPEN' and 'In Progress' in r['rest']


@rule("REQ-1343")
def ci_row_open(r):
    """a CI run row in progress is not OPEN"""
    return bool(re.search(r'\bCI\b', r['title'])) and r['state'] == 'OPEN' and 'In Progress' in r['rest']


@rule("REQ-1345")
def redispatch_open(r):
    """a re-dispatch watch row in progress is not OPEN"""
    return 're-dispatch' in r['title'] and r['state'] == 'OPEN' and 'In Progress' in r['rest']


@rule("REQ-1359")
def partial_without_successor(r):
    """a partial walk report names the walk dispatched to finish it"""
    return 'partial' in r['title'] and 'dispatched' not in r['rest']


@rule("REQ-1360")
def compare_without_run(r):
    """a CI-compare row names the CI run it compares"""
    return 'compare' in r['title'] and not re.search(r'\bCI\b', r['rest'])


@rule("REQ-1362")
def ci_without_baseline(r):
    """a full-CI row names the dev baseline run"""
    return 'full CI' in r['title'] and 'baseline' not in r['rest']


@rule("REQ-1363")
def walk_without_successor(r):
    """a walk report row names the walk dispatched next"""
    return 'walk' in r['title'] and 'dispatched' not in r['rest']


@rule("REQ-1365")
def done_report_without_next(r):
    """a DONE report row names the merge that follows its CI"""
    return 'DONE report' in r['title'] and 'merge' not in r['rest']


@rule("REQ-1367")
def walk_not_gated(r):
    """an unfinished walk row names the walk it is gated on"""
    return 'finish' in r['title'] and 'gated on' not in r['rest']


@rule("REQ-1382")
def cleanup_without_sha(r):
    """a fix-walk row that waits on cleanup carries the fix commit"""
    return 'cleanup waits' in r['title'] and not re.search(r'\b[0-9a-f]{7,40}\b', r['rest'])


SHA = re.compile(r"\b(?=[0-9a-f]*\d)[0-9a-f]{7,40}\b")


def unproven(r):
    return r["state"] == "DONE" and not SHA.search(r["rest"])


@rule("REQ-1050")
def selfwake_done_unproven(r):
    """a closed scout-sweep row carries the commit that acted on it"""
    return ('scout sweep' in r['title'] or 'SELFWAKE' in r['title']) and unproven(r)


@rule("REQ-1051")
def devbase_done_unproven(r):
    """a closed devbase-rescore row carries the commit of the rescore"""
    return ('devbase' in r['title']) and unproven(r)


@rule("REQ-1055")
def next_beat_done_unproven(r):
    """a closed next-beat row carries the commit that appended the beat"""
    return ('next beat' in r['title']) and unproven(r)


@rule("REQ-1056")
def selfwake2_done_unproven(r):
    """a closed sweep row carries the commit that acted on it"""
    return ('scout sweep' in r['title'] or 'SELFWAKE' in r['title']) and unproven(r)


@rule("REQ-1064")
def heartbeat_done_unproven(r):
    """a closed heartbeat row carries the commit of its beat"""
    return (r['title'].strip(' "()').upper().endswith('HEARTBEAT') or 'HEARTBEAT' in r['title']) and unproven(r)


@rule("REQ-1071")
def heartbeat2_done_unproven(r):
    """a closed heartbeat row carries the commit of its beat"""
    return (r['title'].strip(' "()').upper().endswith('HEARTBEAT') or 'HEARTBEAT' in r['title']) and unproven(r)


@rule("REQ-1072")
def selfwake3_done_unproven(r):
    """a closed sweep row carries the commit that acted on it"""
    return ('scout sweep' in r['title'] or 'SELFWAKE' in r['title']) and unproven(r)


@rule("REQ-1073")
def stale_beat_done_unproven(r):
    """a closed stale-beat row carries the commit that appended the beat"""
    return ('beat' in r['title'] and 'stale' in r['title']) and unproven(r)


@rule("REQ-1074")
def selfwake4_done_unproven(r):
    """a closed sweep row carries the commit that acted on it"""
    return ('scout sweep' in r['title'] or 'SELFWAKE' in r['title']) and unproven(r)


@rule("REQ-1075")
def selfwake5_done_unproven(r):
    """a closed sweep row carries the commit that acted on it"""
    return ('scout sweep' in r['title'] or 'SELFWAKE' in r['title']) and unproven(r)


@rule("REQ-1077")
def heartbeat3_done_unproven(r):
    """a closed heartbeat row carries the commit of its beat"""
    return (r['title'].strip(' "()').upper().endswith('HEARTBEAT') or 'HEARTBEAT' in r['title']) and unproven(r)


@rule("REQ-1078")
def selfwake6_done_unproven(r):
    """a closed sweep row carries the commit that acted on it"""
    return ('scout sweep' in r['title'] or 'SELFWAKE' in r['title']) and unproven(r)


# RULES-END


def violations(text):
    return [(r["id"], RULES[r["id"]].__doc__) for r in parse(text) if r["id"] in RULES and RULES[r["id"]](r)]


def main(argv):
    found = violations(Path(argv[0]).read_text())
    print("\n".join(f"{i}: {m}" for i, m in found))
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
