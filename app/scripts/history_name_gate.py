#!/usr/bin/env python3
import os
import subprocess
import sys


def names(path):
    with open(path, encoding="utf-8") as f:
        return [n.strip().lower() for n in f if n.strip() and not n.startswith("#")]


def hits(repo, rev_range, private):
    log = subprocess.run(["git", "-C", repo, "log", "-p", "--format=commit %h%n%an %ae%n%B", rev_range], capture_output=True, text=True, check=True).stdout
    found = {}
    commit = ""
    for line in log.splitlines():
        if line.startswith("commit "):
            commit = line.split()[1]
        low = line.lower()
        for n in private:
            if n in low:
                found.setdefault(commit, set()).add(n)
    return found


def main(argv):
    if len(argv) != 3 or not os.environ.get("INSPIRE_LEDGER_PRIVATE_NAMES"):
        print("usage: INSPIRE_LEDGER_PRIVATE_NAMES=<file> history_name_gate.py REPO REV_RANGE (the range a push would publish)")
        return 2
    found = hits(argv[1], argv[2], names(os.environ["INSPIRE_LEDGER_PRIVATE_NAMES"]))
    for commit, ns in sorted(found.items()):
        print(f"{commit}: {len(ns)} private name(s) in the history a push would publish")
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
