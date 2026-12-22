import subprocess, sys

ROOT_ALLOWED = {"inspire_installer.py", "README.md", "LICENSE", "CLAUDE.md", "app", ".github", ".gitignore", ".gitattributes", ".isaac"}


def stray_root_entries(names):
    return sorted(n for n in names if n not in ROOT_ALLOWED)


def main(argv=None):
    names = subprocess.run(["git", "ls-tree", "--name-only", (argv or sys.argv[1:] or ["HEAD"])[0]], capture_output=True, text=True, check=True).stdout.split()
    stray = stray_root_entries(names)
    print("\n".join(stray))
    return 1 if stray else 0


if __name__ == "__main__":
    sys.exit(main())
