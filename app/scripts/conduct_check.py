#!/usr/bin/env python3
import argparse
import json
import os
import re
import subprocess
import sys
from datetime import datetime, timedelta, timezone

STAMP = re.compile(r"\b(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})Z?\b")
BURN_LIMIT_USD_PER_HOUR = 16.0


def parse_stamp(text):
    return datetime.strptime(text, "%Y-%m-%dT%H:%MZ").replace(tzinfo=timezone.utc)


def stamps_ahead(text, now, slack_minutes=2):
    limit = now + timedelta(minutes=slack_minutes)
    found = (parse_stamp(f"{d}T{t}Z") for d, t in STAMP.findall(text))
    return [s.strftime("%Y-%m-%dT%H:%MZ") for s in found if s > limit]


def burn_over(hours, limit=BURN_LIMIT_USD_PER_HOUR):
    return [(label, usd) for label, usd in hours if usd > limit]


def bundled_merges(merges):
    return [sha for sha, parents, subject in merges if parents > 2 or re.search(r"\bbundle", subject, re.I)]


def deadline_missed(deadline, done, now):
    stop = parse_stamp(deadline)
    return (done is None and now > stop) or (done is not None and parse_stamp(done) > stop)


TERMINAL = {"DONE", "BLOCKED", "FAILED", "STALLED", "CLOSED", "WAITING"}
SWEEP_MINUTES = 10
IDLE_MINUTES = 30
LIVE_BUILDERS = 6
REFILL_TARGET = 14
STATUS_FRESH_MINUTES = 30


def null_beats(lines):
    bad = []
    for n, line in enumerate(lines, 1):
        if not line.strip():
            continue
        counts = json.loads(line).get("counts")
        if not isinstance(counts, dict) or not counts or any(v is None for v in counts.values()):
            bad.append(n)
    return bad


def unacted(events, now, minutes=SWEEP_MINUTES):
    bad = []
    for e in events:
        if e["state"] not in TERMINAL and e["state"] != "STALL":
            continue
        end = parse_stamp(e["acted"]) if e.get("acted") else now
        if end - parse_stamp(e["seen"]) > timedelta(minutes=minutes):
            bad.append(e["id"])
    return bad


def idle_builders(sessions, minutes=IDLE_MINUTES):
    return [s["id"] for s in sessions if s.get("live") and s.get("idle_min", 0) >= minutes]


def live_short(sessions, target=LIVE_BUILDERS):
    live = sum(1 for s in sessions if s.get("live"))
    return [f"{live} live of {target}"] if live < target else []


def stale_status(files, now, minutes=STATUS_FRESH_MINUTES):
    return [f"{f} {'missing' if m is None else 'stale'}" for f, m in files if m is None or now - m > timedelta(minutes=minutes)]


def reply_missing(text, target, require_eta=False):
    bad = [] if re.search(rf"\bLIVE\s+\d+/{target}\b", text) else [f"reply lacks LIVE n/{target}"]
    return bad + ([] if not require_eta or re.search(r"\bETA\b", text) else ["reply lacks ETA"])


def refill(sessions, files, now, reply=None, target=REFILL_TARGET, require_eta=False):
    bad = live_short(sessions, target) + finished_open(sessions) + idle_builders(sessions) + stale_status(files, now)
    return bad + (reply_missing(reply, target, require_eta) if reply is not None else [])


def finished_open(sessions):
    return [s["id"] for s in sessions if s.get("state") in TERMINAL and not s.get("archived") and not s.get("rolled_over")]


def closed_predecessors(sessions):
    return [s["id"] for s in sessions if s.get("rolled_over") and s.get("archived")]


def git(repo, *args):
    r = subprocess.run(["git", "-C", repo, *args], capture_output=True, text=True)
    if r.returncode:
        raise RuntimeError(f"git {' '.join(args)}: {r.stderr.strip()}")
    return r.stdout


def merges_on(repo, branch, count=200):
    out = git(repo, "log", "--merges", f"-{count}", "--format=%H%x09%P%x09%s", branch)
    return [(sha, len(parents.split()), subject) for sha, parents, subject in (l.split("\t", 2) for l in out.splitlines() if l)]


def on_branch(repo, sha, branch):
    return branch in {b.strip() for b in git(repo, "branch", "-r", "--contains", sha).splitlines()}


def main(argv=None):
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("state-times")
    s.add_argument("file")
    b = sub.add_parser("burn")
    b.add_argument("--hour", action="append", nargs=2, metavar=("LABEL", "USD"), required=True)
    m = sub.add_parser("bundles")
    m.add_argument("--repo", default=".")
    m.add_argument("--branch", default="origin/dev")
    d = sub.add_parser("deadline")
    d.add_argument("deadline")
    d.add_argument("--done")
    c = sub.add_parser("on-dev")
    c.add_argument("sha")
    c.add_argument("--repo", default=".")
    c.add_argument("--branch", default="origin/dev")
    bt = sub.add_parser("beats")
    bt.add_argument("file")
    ev = sub.add_parser("sweep")
    ev.add_argument("file")
    ss = sub.add_parser("sessions")
    ss.add_argument("file")
    ss.add_argument("--target", type=int, default=LIVE_BUILDERS)
    rf = sub.add_parser("refill")
    rf.add_argument("file")
    rf.add_argument("--status", action="append", default=[])
    rf.add_argument("--reply")
    rf.add_argument("--target", type=int, default=REFILL_TARGET)
    rf.add_argument("--require-eta", action="store_true")
    a = ap.parse_args(argv)
    now = datetime.now(timezone.utc)
    if a.cmd == "state-times":
        bad = stamps_ahead(open(a.file).read(), now)
    elif a.cmd == "burn":
        bad = burn_over([(l, float(u)) for l, u in a.hour])
    elif a.cmd == "bundles":
        bad = bundled_merges(merges_on(a.repo, a.branch))
    elif a.cmd == "beats":
        bad = null_beats(open(a.file).read().splitlines())
    elif a.cmd == "sweep":
        bad = unacted(json.load(open(a.file)), now)
    elif a.cmd == "sessions":
        rows = json.load(open(a.file))
        bad = idle_builders(rows) + live_short(rows, a.target) + finished_open(rows) + closed_predecessors(rows)
    elif a.cmd == "refill":
        stamps = [(f, datetime.fromtimestamp(os.path.getmtime(f), timezone.utc) if os.path.exists(f) else None) for f in a.status]
        bad = refill(json.load(open(a.file)), stamps, now, a.reply, a.target, a.require_eta)
    elif a.cmd == "deadline":
        bad = [a.deadline] if deadline_missed(a.deadline, a.done, now) else []
    else:
        bad = [] if on_branch(a.repo, a.sha, a.branch) else [a.sha]
    for item in bad:
        print(f"VIOLATION {a.cmd}: {item}")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
