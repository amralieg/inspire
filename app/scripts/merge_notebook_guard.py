#!/usr/bin/env python3
"""REQ-294 merge guard: fail when a merge commit loses lines that a parent added to the agent notebook.

Usage: python3 scripts/merge_notebook_guard.py [--repo DIR] [--rev MERGE_SHA] [--allow FILE] [PATH ...]
For each parent, the decoded cell-source lines it added since the merge base must still be in the merged file. A line a later change
intentionally replaced is listed, one per line, in the --allow file. Exit 1 lists every dropped line. A non-merge
commit passes."""
import argparse
import ast
import json
import subprocess
import sys

DEFAULT_PATHS = ["app/agent/agent/dbx_inspire_ai_agent.ipynb", "app/dbx_inspire_ai_agent.ipynb"]


def git(repo, *args):
    r = subprocess.run(["git", "-C", repo, *args], capture_output=True, text=True)
    if r.returncode:
        raise RuntimeError(f"git {' '.join(args)}: {r.stderr.strip()}")
    return r.stdout


def cells_of(text):
    try:
        return [c for c in json.loads(text)["cells"] if c.get("cell_type") == "code"]
    except (ValueError, KeyError, TypeError):
        return None


def source_lines(text):
    cells = cells_of(text)
    if cells is None:
        return text.splitlines()
    return [l.rstrip("\n") for c in cells for l in (c["source"] if isinstance(c["source"], list) else c["source"].splitlines())]


def added_lines(repo, base, parent, path):
    before = set(source_lines(git(repo, "show", f"{base}:{path}")))
    return [l for l in source_lines(git(repo, "show", f"{parent}:{path}")) if l not in before]


def unparsable(repo, rev, paths):
    found = []
    for path in paths:
        try:
            cells = cells_of(git(repo, "show", f"{rev}:{path}"))
        except RuntimeError:
            continue
        for index, cell in enumerate(cells or []):
            lines = cell["source"] if isinstance(cell["source"], list) else cell["source"].splitlines(True)
            try:
                ast.parse("".join(l for l in lines if not l.startswith("%")))
            except SyntaxError:
                found.append((path, index))
    return found


def dropped(repo, rev, paths, allowed=frozenset()):
    parents = git(repo, "rev-list", "--parents", "-n", "1", rev).split()[1:]
    if len(parents) < 2:
        return []
    base = git(repo, "merge-base", "--octopus", *parents).strip()
    found = []
    for path in paths:
        try:
            merged = set(source_lines(git(repo, "show", f"{rev}:{path}")))
        except RuntimeError:
            continue  # file absent in the merge result and not a notebook merge
        for parent in parents:
            try:
                added = added_lines(repo, base, parent, path)
            except RuntimeError:
                continue
            for line in added:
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
    allowed = frozenset(open(a.allow).read().splitlines()) if a.allow else frozenset()
    found = dropped(a.repo, a.rev, a.paths or DEFAULT_PATHS, allowed)
    for path, parent, line in found:
        print(f"MERGE DROPPED {path} (added by parent {parent}): {line.strip()[:160]}")
    if found:
        print(f"{len(found)} parent-added notebook line(s) missing from the merge")
    broken = unparsable(a.repo, a.rev, a.paths or DEFAULT_PATHS) if len(git(a.repo, "rev-list", "--parents", "-n", "1", a.rev).split()) > 2 else []
    for path, index in broken:
        print(f"MERGE UNPARSABLE {path}: code cell {index} does not parse")
    return 1 if found or broken else 0


if __name__ == "__main__":
    sys.exit(main())
