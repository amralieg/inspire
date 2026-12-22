#!/usr/bin/env python3
import argparse
import re
import subprocess
import sys

AGENTIC_REF = "rc3/agentic-app"


def git(repo, *args, ok=()):
    r = subprocess.run(["git", "-C", repo, *args], capture_output=True, text=True)
    if r.returncode and r.returncode not in ok:
        raise RuntimeError(f"git {' '.join(args)}: {r.stderr.strip()}")
    return r


def violations(repo, version, agentic=AGENTIC_REF):
    tags = [t for t in git(repo, "tag", "-l", f"v{version}-rc.*").stdout.split() if re.fullmatch(rf"v{re.escape(version)}-rc\.\d+", t)]
    found = []
    if len(tags) > 1:
        found.append(f"{len(tags)} RCs published for {version} ({', '.join(sorted(tags))}); ONE final RC only")
    if git(repo, "rev-parse", "--verify", "-q", agentic, ok=(1,)).returncode == 0:
        for t in tags:
            if git(repo, "merge-base", "--is-ancestor", agentic, t, ok=(1,)).returncode:
                found.append(f"{t} does not contain {agentic}; the RC must be one build with both")
    return found


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--repo", default=".")
    ap.add_argument("--version", default="")
    ap.add_argument("--agentic", default=AGENTIC_REF)
    a = ap.parse_args(argv)
    if not a.version:
        return 0
    found = violations(a.repo, a.version, a.agentic)
    for line in found:
        print(f"ONE RC (D-ONE-RC): {line}")
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main())
