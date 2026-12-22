#!/usr/bin/env python3
"""REQ-1131: fail when the committed build output is older than the source it is built from.

Usage: python3 scripts/dist_fresh_check.py --repo REPO --src PATH [--src PATH...] --dist PATH
Passes when the last commit touching --dist is the same as, or a descendant of, the last commit touching every --src.
"""
import argparse
import subprocess
import sys


def last(repo, path):
    return subprocess.run(["git", "-C", repo, "log", "-1", "--format=%H", "--", path], capture_output=True, text=True).stdout.strip()


def stale_sources(repo, srcs, dist):
    d = last(repo, dist)
    out = []
    for s in srcs:
        c = last(repo, s)
        if c and (not d or subprocess.run(["git", "-C", repo, "merge-base", "--is-ancestor", c, d]).returncode != 0):
            out.append(f"{s}: last changed in {c[:9]}, after {dist} was last rebuilt ({d[:9] or 'never'})")
    return out


def main(argv):
    ap = argparse.ArgumentParser()
    ap.add_argument("--repo", default=".")
    ap.add_argument("--src", action="append", required=True)
    ap.add_argument("--dist", required=True)
    a = ap.parse_args(argv)
    bad = stale_sources(a.repo, a.src, a.dist)
    print("\n".join(bad) if bad else "dist is current")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
