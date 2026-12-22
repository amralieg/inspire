#!/usr/bin/env python3
import argparse
import json
import os
import subprocess
import sys
import time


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
        rows.append({"path": path, "branch": w.get("branch", "").replace("refs/heads/", ""), "dirty": dirty, "unpushed": int(ahead or 0), "live": live, "quiet_s": int(time.time()) - int(git(path, "log", "-1", "--format=%ct") or 0)})
    return rows


def stalled(rows, limit_s):
    return [r for r in rows if r["live"] and r.get("quiet_s", 0) > limit_s]


def closeable(rows):
    return [r for r in rows if not r["live"] and r.get("dirty", 0) == 0 and r.get("unpushed", 0) == 0 and r.get("branch", "")]


def report(rows, as_json=False):
    if as_json:
        return json.dumps({"live": sum(r["live"] for r in rows), "idle": sum(not r["live"] for r in rows), "worktrees": rows})
    return "\n".join(f"{'live' if r['live'] else 'idle'}\t{r['branch']}\tdirty={r['dirty']}\tunpushed={r['unpushed']}\t{r['path']}" for r in rows)


def default_target(env):
    try:
        return max(int(env.get("INSPIRE_BUILDER_TARGET", "")), 0)
    except ValueError:
        return 14


def beat(rows, target):
    live = sum(r["live"] for r in rows)
    return f"live {live}/{target}, refill {max(target - live, 0)}, close {len(closeable(rows))}"


def render(rows, as_json=False, stalled_min=None, target=None):
    if target is not None:
        return beat(rows, target)
    if stalled_min is not None:
        rows = stalled(rows, stalled_min * 60)
    return report(rows, as_json)


def main(argv):
    ap = argparse.ArgumentParser()
    ap.add_argument("repo", nargs="?", default=".")
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--stalled", type=int, default=None)
    ap.add_argument("--target", type=int, nargs="?", const=-1, default=None)
    a = ap.parse_args(argv[1:])
    print(render(sweep(a.repo), a.json, a.stalled, default_target(os.environ) if a.target == -1 else a.target))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
