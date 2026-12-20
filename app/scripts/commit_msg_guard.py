#!/usr/bin/env python3
"""REQ-071: no commit message that is about to join dev may carry a 15-19 digit number (a Databricks run id, job id or similar).

The CI leak scan reads the messages of every commit of a dev push and fails on a real long number; dev history cannot be rewritten,
so three run-id subjects (ledger "my-aws run <id>" commits) turned the leak job red on each push after them. Put run ids in the result
file or the ledger instead. premerge-check.sh runs this before any merge, so the number is caught while the branch can still be amended.

Usage: python3 commit_msg_guard.py [--repo .] [--base origin/dev] [--rev HEAD]   (exit 1 lists each offending commit)
A repeated digit (111111111111111) or the counting string 1234567890123456789 is synthetic and allowed, like the CI scanner's own rule.
"""
import argparse
import re
import subprocess
import sys

LONG = re.compile(r"(?<![0-9A-Za-z])\d{15,19}(?![0-9A-Za-z])")  # a hex SHA that happens to hold digits is not a bare number


def synthetic(number):
    return len(set(number)) == 1 or number in "12345678901234567890"


def offending(message):
    return [n for n in LONG.findall(message) if not synthetic(n)]


def check(repo, base, rev):
    out = subprocess.run(["git", "-C", repo, "log", "--format=%H%x00%B%x01", f"{base}..{rev}"], capture_output=True, text=True, check=True).stdout
    bad = []
    for entry in filter(None, out.split("\x01")):
        sha, _, body = entry.strip("\n").partition("\x00")
        found = offending(body)
        if found:
            bad.append((sha[:9], found))
    return bad


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--repo", default=".")
    ap.add_argument("--base", default="origin/dev")
    ap.add_argument("--rev", default="HEAD")
    a = ap.parse_args(argv)
    bad = check(a.repo, a.base, a.rev)
    for sha, found in bad:
        print(f"commit {sha}: message carries {', '.join(found)} (a 15-19 digit number); amend it, run ids go in the result file")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
