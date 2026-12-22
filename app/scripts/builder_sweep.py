#!/usr/bin/env python3
import os
import subprocess
import sys


def git(path, *args):
    p = subprocess.run(["git", "-C", path, *args], capture_output=True, text=True)
    return p.stdout.strip() if p.returncode == 0 else ""


def worktrees(repo):
    found, cur = [], {}
    for line in git(repo, "worktree", "list", "--porcelain").splitlines() + [""]:
        if not line:
            if cur:
                found.append(cur)
            cur = {}
        else:
            k, _, v = line.partition(" ")
            cur[k] = v
    return found


def live_cwds():
    out = set()
    for pid in os.listdir("/proc"):
        if pid.isdigit():
            try:
                out.add(os.readlink(f"/proc/{pid}/cwd"))
            except OSError:
                pass
    return out


def sweep(repo, cwds=None):
    cwds = live_cwds() if cwds is None else cwds
    rows = []
    for w in worktrees(repo):
        path = w.get("worktree", "")
        dirty = len([l for l in git(path, "status", "--porcelain").splitlines() if l and not l.startswith("??")])
        ahead = git(path, "rev-list", "--count", "@{upstream}..HEAD")
        live = any(c == path or c.startswith(path + os.sep) for c in cwds)
        rows.append({"path": path, "branch": w.get("branch", "").replace("refs/heads/", ""), "dirty": dirty, "unpushed": int(ahead or 0), "live": live})
    return rows


def main(argv):
    for r in sweep(argv[1] if len(argv) > 1 else "."):
        print(f"{'live' if r['live'] else 'idle'}\t{r['branch']}\tdirty={r['dirty']}\tunpushed={r['unpushed']}\t{r['path']}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
