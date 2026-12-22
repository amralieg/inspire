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


def feature_deadline(repo, since, minimum=1):
    done = done_since(repo, since)
    return {"met": len(done) >= minimum, "done": done, "missing": max(0, minimum - len(done))}


if __name__ == "__main__":
    r = feature_deadline(sys.argv[1], sys.argv[2])
    print("\n".join(r["done"]))
    sys.exit(0 if r["met"] else 1)
