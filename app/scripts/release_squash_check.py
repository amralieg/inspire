import re
import subprocess
import sys


def git(*args):
    return subprocess.run(["git", *args], capture_output=True, text=True, check=True).stdout


def squash_problems(base, ref, expected_tree, private_names):
    out = []
    commits = git("rev-list", f"{base}..{ref}").split()
    if len(commits) != 1:
        out.append(f"commits_on_base={len(commits)}")
    if git("rev-parse", f"{ref}^{{tree}}").strip() != expected_tree:
        out.append("tree_differs_from_walked")
    log = git("log", "--format=%an %ae %B", f"{base}..{ref}")
    for name in private_names:
        if re.search(re.escape(name), log, re.I):
            out.append("private_name_in_log")
            break
    return out


def main(argv):
    base, ref, tree, names_file = argv[1:5]
    with open(names_file, encoding="utf-8") as f:
        names = [n.strip() for n in f if n.strip()]
    problems = squash_problems(base, ref, tree, names)
    for p in problems:
        print(p)
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
