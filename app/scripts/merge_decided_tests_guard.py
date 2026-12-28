import argparse
import os
import re
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from merge_notebook_guard import added_lines  # noqa: E402

TOKEN = re.compile(r"\w+|[^\w\s]")
TEST_PATH = re.compile(r"(^|/)(tests?|__tests__)/|(^|/)test_[^/]*$|[._]tests?\.[a-z]+$")


def git(repo, *args):
    return subprocess.run(["git", "-C", repo, *args], capture_output=True, text=True, check=True).stdout


def changed(repo, a, b):
    return {f for f in git(repo, "diff", "--name-only", "--no-renames", a, b).splitlines() if TEST_PATH.search(f)}


def kept(line, merged):
    want = TOKEN.findall(line)
    for m in merged:
        it = iter(TOKEN.findall(m))
        if all(t in it for t in want):
            return True
    return False


def overridden(repo, rev, decided):
    parents = git(repo, "rev-list", "--parents", "-n", "1", rev).split()[1:]
    if len(parents) < 2:
        return []
    decided_sha = git(repo, "rev-parse", decided).strip() if decided else parents[0]
    other = next(p for p in parents if p != decided_sha)
    base = git(repo, "merge-base", decided_sha, other).strip()
    contested = changed(repo, base, decided_sha) & changed(repo, base, other)
    bad = set()
    for path in sorted(contested):
        try:
            merged = git(repo, "show", f"{rev}:{path}").splitlines()
        except subprocess.CalledProcessError:
            continue
        exact = set(merged)
        if any(l.strip() and l not in exact and not kept(l, merged) for l in added_lines(repo, base, decided_sha, path)):
            bad.add(path)
    return sorted(bad)


def main(argv):
    ap = argparse.ArgumentParser()
    ap.add_argument("--repo", default=".")
    ap.add_argument("--rev", default="HEAD")
    ap.add_argument("--decided")
    args = ap.parse_args(argv[1:])
    decided = f"{args.rev}^1" if not args.decided else args.decided
    bad = overridden(args.repo, args.rev, decided)
    for f in bad:
        print(f"{f}: merge result differs from the decided side, decided tests must win")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
