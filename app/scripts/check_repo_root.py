import subprocess
import sys

ALLOWED = {".github", ".gitignore", "CLAUDE.md", "LICENSE", "README.md", "app", "inspire_installer.py"}


def stray_root_entries(paths):
    return sorted({p.split("/", 1)[0] for p in paths} - ALLOWED)


def main():
    top = subprocess.run(["git", "rev-parse", "--show-toplevel"], capture_output=True, text=True, check=True).stdout.strip()
    out = subprocess.run(["git", "ls-files"], cwd=top, capture_output=True, text=True, check=True).stdout.split("\n")
    stray = stray_root_entries([p for p in out if p])
    if stray:
        print("unexpected repo-root entries: " + ", ".join(stray))
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
