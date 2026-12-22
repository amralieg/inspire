#!/usr/bin/env python3
import argparse
import re
import subprocess
import sys

NOTEBOOK = "app/agent/agent/dbx_inspire_ai_agent.ipynb"
PRE_S1_BYTES = 5992206
TARGET = re.compile(r"int2$")


def git(repo, *args):
    r = subprocess.run(["git", "-C", repo, *args], capture_output=True)
    if r.returncode:
        raise RuntimeError(f"git {' '.join(args)}: {r.stderr.decode().strip()}")
    return r.stdout


def frozen(repo, rev, branch, path=NOTEBOOK, limit=PRE_S1_BYTES):
    if not TARGET.search(branch):
        return None
    parents = git(repo, "rev-list", "--parents", "-n", "1", rev).decode().split()[1:]
    if len(parents) < 2:
        return None
    if not git(repo, "diff", "--name-only", parents[0], rev, "--", path).strip():
        return None
    size = len(git(repo, "show", f"{rev}:{path}"))
    return size if size >= limit else None


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--repo", default=".")
    ap.add_argument("--rev", default="HEAD")
    ap.add_argument("--branch")
    ap.add_argument("--path", default=NOTEBOOK)
    ap.add_argument("--limit", type=int, default=PRE_S1_BYTES)
    a = ap.parse_args(argv)
    branch = a.branch or git(a.repo, "rev-parse", "--abbrev-ref", "HEAD").decode().strip()
    size = frozen(a.repo, a.rev, branch, a.path, a.limit)
    if size is not None:
        print(f"NOTEBOOK FREEZE (D-NBFREEZE): merge into {branch} touches {a.path} at {size} B, not below {a.limit} B (S1 size lever not landed)")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
