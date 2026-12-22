#!/usr/bin/env python3
import argparse
import subprocess
import sys


def git(repo, *args):
    r = subprocess.run(["git", "-C", repo, *args], capture_output=True, text=True)
    return r.returncode, r.stdout


def leaking_commits(repo, names, rev_range):
    found = []
    for name in [n for n in names if n.strip()]:
        _, out = git(repo, "log", "-i", "-F", "-G" + name, "--format=%H", rev_range)
        found += [(sha, name) for sha in out.split() if (sha, name) not in found]
    return found


def branches_holding(repo, sha):
    _, out = git(repo, "branch", "-a", "--contains", sha, "--format=%(refname:short)")
    return out.split()


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("repo")
    ap.add_argument("names_file")
    ap.add_argument("--remote", default="origin")
    ap.add_argument("--branch")
    ap.add_argument("--push", action="store_true")
    a = ap.parse_args(argv)
    names = open(a.names_file).read().splitlines()
    rev = "--all" if not a.branch else "%s/%s..HEAD" % (a.remote, a.branch)
    found = leaking_commits(a.repo, names, rev)
    for sha, _ in found:
        print("LEAK %s on %s" % (sha[:9], ",".join(branches_holding(a.repo, sha)) or "no branch"))
    if found:
        return 1
    if a.push:
        return git(a.repo, "push", a.remote, "HEAD:refs/heads/" + a.branch)[0]
    return 0


if __name__ == "__main__":
    sys.exit(main())
