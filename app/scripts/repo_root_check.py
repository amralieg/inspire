#!/usr/bin/env python3
import subprocess
import sys

ALLOWED = {"CLAUDE.md", "LICENSE", "README.md", "app", "inspire_installer.py"}


def stray(names):
    return sorted(n for n in names if n not in ALLOWED and not n.startswith("."))


def tracked_root(repo, ref="HEAD"):
    out = subprocess.run(["git", "-C", repo, "ls-tree", "--name-only", ref], capture_output=True, text=True, check=True).stdout
    return out.split("\n")[:-1] if out.endswith("\n") else out.split("\n")


def main(argv):
    repo = argv[1] if len(argv) > 1 else "."
    ref = argv[2] if len(argv) > 2 else "HEAD"
    bad = stray(tracked_root(repo, ref))
    for name in bad:
        print(f"repo root holds {name}: only {', '.join(sorted(ALLOWED))} and dot files belong there")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
