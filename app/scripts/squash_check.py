import argparse
import subprocess
import sys


def git(repo, *args):
    return subprocess.run(["git", "-C", repo, *args], check=True, capture_output=True, text=True).stdout


def violations(repo, base, ref, names, tree=None):
    found = []
    count = len(git(repo, "rev-list", f"{base}..{ref}").split())
    if count != 1:
        found.append(f"{ref} is {count} commits past {base}, not one squash commit")
    history = git(repo, "log", "-p", f"{base}..{ref}").lower()
    found += [f"history holds the name {n}" for n in names if n and n.lower() in history]
    if tree and git(repo, "rev-parse", f"{ref}^{{tree}}").strip() != git(repo, "rev-parse", f"{tree}^{{tree}}").strip():
        found.append(f"{ref} tree differs from {tree}")
    return found


def main(argv=None):
    p = argparse.ArgumentParser()
    p.add_argument("--repo", default=".")
    p.add_argument("--base", required=True)
    p.add_argument("--ref", required=True)
    p.add_argument("--tree")
    p.add_argument("--names-file")
    a = p.parse_args(argv)
    names = open(a.names_file).read().split() if a.names_file else []
    found = violations(a.repo, a.base, a.ref, names, a.tree)
    for f in found:
        print(f)
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main())
