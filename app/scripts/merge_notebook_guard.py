#!/usr/bin/env python3
"""REQ-294 merge guard: fail when a merge commit loses lines that a parent added to the agent notebook.

Usage: python3 scripts/merge_notebook_guard.py [--repo DIR] [--rev MERGE_SHA] [--allow FILE] [PATH ...]
For each parent, the lines it added since the merge base must still be in the merged file. A line a later change
intentionally replaced is listed, one per line, in the --allow file. Exit 1 lists every dropped line. A non-merge
commit passes."""
import argparse
import subprocess
import sys

DEFAULT_PATHS = ["app/agent/agent/dbx_inspire_ai_agent.ipynb", "app/dbx_inspire_ai_agent.ipynb"]


def git(repo, *args):
    r = subprocess.run(["git", "-C", repo, *args], capture_output=True, text=True)
    if r.returncode:
        raise RuntimeError(f"git {' '.join(args)}: {r.stderr.strip()}")
    return r.stdout


def added_lines(repo, base, parent, path):
    out = git(repo, "diff", "--unified=0", "--no-color", base, parent, "--", path)
    return [l[1:] for l in out.splitlines() if l.startswith("+") and not l.startswith("+++")]


def rerere_on(repo):
    r = subprocess.run(["git", "-C", repo, "config", "--type=bool", "rerere.enabled"], capture_output=True, text=True)
    return r.stdout.strip() == "true"


def dropped(repo, rev, paths, allowed=frozenset()):
    parents = git(repo, "rev-list", "--parents", "-n", "1", rev).split()[1:]
    if len(parents) < 2:
        return []
    base = git(repo, "merge-base", "--octopus", *parents).strip()
    found = []
    for path in paths:
        try:
            merged = set(git(repo, "show", f"{rev}:{path}").splitlines())
        except RuntimeError:
            continue  # file absent in the merge result and not a notebook merge
        for parent in parents:
            for line in added_lines(repo, base, parent, path):
                if line.strip() and line not in merged and line not in allowed:
                    found.append((path, parent[:9], line))
    return found


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--repo", default=".")
    ap.add_argument("--rev", default="HEAD")
    ap.add_argument("--allow")
    ap.add_argument("paths", nargs="*")
    a = ap.parse_args(argv)
    if rerere_on(a.repo):
        print("MERGE REFUSED rerere.enabled is true: it replays old conflict resolutions on the notebook and hides dropped lines; run git config rerere.enabled false")
        return 1
    allowed = frozenset(open(a.allow).read().splitlines()) if a.allow else frozenset()
    found = dropped(a.repo, a.rev, a.paths or DEFAULT_PATHS, allowed)
    for path, parent, line in found:
        print(f"MERGE DROPPED {path} (added by parent {parent}): {line.strip()[:160]}")
    if found:
        print(f"{len(found)} parent-added notebook line(s) missing from the merge")
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main())
