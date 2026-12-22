#!/usr/bin/env python3
import argparse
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
    a = ap.parse_args(argv)
    now = datetime.now(timezone.utc)
    if a.cmd == "state-times":
        bad = stamps_ahead(open(a.file).read(), now)
    elif a.cmd == "burn":
        bad = burn_over([(l, float(u)) for l, u in a.hour])
    elif a.cmd == "bundles":
        bad = bundled_merges(merges_on(a.repo, a.branch))
    elif a.cmd == "deadline":
        bad = [a.deadline] if deadline_missed(a.deadline, a.done, now) else []
    else:
        bad = [] if on_branch(a.repo, a.sha, a.branch) else [a.sha]
    for item in bad:
        print(f"VIOLATION {a.cmd}: {item}")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
