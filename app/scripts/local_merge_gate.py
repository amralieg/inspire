#!/usr/bin/env python3
"""REQ-176: "OK Local Merge" approves a local git merge into the integration worktree and nothing that leaves the machine.

  local_merge_gate.py --commands COMMANDS.txt

COMMANDS.txt holds the commands one session ran under that approval, one per line. Any `git push` or `gh pr merge` line is printed as
`VIOLATION <line number>`; exit 1. Otherwise exit 0.
"""
import argparse
import re
import sys

OUTWARD = re.compile(r"\bgit\b[^\n;&|]*?\spush\b|\bgh\s+pr\s+merge\b")


def outward_lines(text):
    return [n for n, line in enumerate(text.splitlines(), 1) if OUTWARD.search(line)]


def main(argv):
    ap = argparse.ArgumentParser()
    ap.add_argument("--commands", required=True)
    a = ap.parse_args(argv)
    found = outward_lines(open(a.commands, encoding="utf-8").read())
    for n in found:
        print("VIOLATION %d pushes or merges remotely under a local-merge approval" % n)
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
