import argparse
import re
import subprocess
import sys

TEST_PATH = re.compile(r"(^|/)(tests?|__tests__)/|(^|/)test_[^/]*$|[._]tests?\.[a-z]+$")
ASSERT = re.compile(r"\b(assert\w*|expect)\b")


def git(repo, *args):
    return subprocess.run(["git", "-C", repo, *args], capture_output=True, text=True, check=True).stdout


def weakened(repo, base, head):
    balance = {}
    current = None
    for line in git(repo, "diff", "--no-renames", "-U0", f"{base}..{head}").splitlines():
        if line.startswith("+++ ") or line.startswith("--- "):
            name = line[4:]
            if name != "/dev/null":
                current = name[2:] if name[:2] in ("a/", "b/") else name
            continue
        if current and TEST_PATH.search(current) and line[:1] in "+-" and ASSERT.search(line[1:]):
            balance[current] = balance.get(current, 0) + (1 if line[0] == "-" else -1)
    return sorted(f for f, n in balance.items() if n > 0)


def main(argv):
    ap = argparse.ArgumentParser()
    ap.add_argument("--repo", default=".")
    ap.add_argument("--base", required=True)
    ap.add_argument("--head", default="HEAD")
    args = ap.parse_args(argv[1:])
    bad = weakened(args.repo, args.base, args.head)
    for f in bad:
        print(f"{f}: decided test assertions removed or weakened with no equal added")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
