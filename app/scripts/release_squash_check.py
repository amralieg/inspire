import os
import re
import subprocess
import sys
import tempfile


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


def self_test():
    with tempfile.TemporaryDirectory() as d:
        run = lambda *a: subprocess.run(["git", "-C", d, "-c", "user.name=t", "-c", "user.email=t@example.com", *a], capture_output=True, text=True, check=True).stdout.strip()
        run("init", "-q")
        for i in range(3):
            open(os.path.join(d, "f"), "w").write(str(i))
            run("add", "f")
            run("commit", "-qm", f"c{i}")
        cwd = os.getcwd()
        os.chdir(d)
        try:
            found = squash_problems(run("rev-list", "--max-parents=0", "HEAD"), "HEAD", "0" * 40, [])
        finally:
            os.chdir(cwd)
    print("release squash check fires" if found == ["commits_on_base=2", "tree_differs_from_walked"] else f"release squash check silent: {found}")
    return 0 if found else 1


def main(argv):
    if argv[1:2] == ["--self-test"]:
        return self_test()
    base, ref, tree, names_file = argv[1:5]
    with open(names_file, encoding="utf-8") as f:
        names = [n.strip() for n in f if n.strip()]
    problems = squash_problems(base, ref, tree, names)
    for p in problems:
        print(p)
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
