#!/usr/bin/env python3
import re
import subprocess
import sys

LEDGER = "app/docs/requirements/ledger.md"
ROW_ID = re.compile(r"^\+\|\s*((?:REQ|D)-[\w-]+)\s*\|")


def git(repo, *args):
    p = subprocess.run(["git", "-C", repo, *args], capture_output=True, text=True)
    return p.stdout if p.returncode == 0 else ""


def done_since(repo, since, kind="feature", counts=()):
    seen = []
    for line in git(repo, "log", f"--since={since}", "-p", "--format=", "--", LEDGER).splitlines():
        m = ROW_ID.match(line)
        if m and "| DONE |" in line and f"| {kind} |" in line and m.group(1) not in seen:
            seen.append(m.group(1))
    return seen + [c for c in counts if c not in seen]


if __name__ == "__main__":
    print("\n".join(done_since(sys.argv[1], sys.argv[2])))
