import re, subprocess, sys


def unpushed(text, repo="."):
    out = []
    for sha in re.findall(r"\b[0-9a-f]{7,40}\b", text):
        r = subprocess.run(["git", "-C", repo, "branch", "-r", "--contains", sha], capture_output=True, text=True)
        if r.returncode != 0 or not r.stdout.strip():
            out.append(sha)
    return out


def main(argv):
    bad = unpushed(argv[1])
    for s in bad:
        print(f"{s}: relayed but not on any remote branch")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
