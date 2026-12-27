#!/usr/bin/env python3
import json
import re
import subprocess
import sys

from conduct_common import sha

SHA = re.compile(sha())


def merge_claims_without_sha(lines):
    return [l for l in lines if re.search(r"\bmerged\b", l, re.I) and not SHA.search(l)]


def unruled_check_changes(items):
    return [i.get("check", "?") for i in items if i.get("changed") and not re.search(r"\bD-[A-Za-z0-9-]+\b", str(i.get("ruling", "")))]


def forbidden_merge_violations(state):
    bad = set(state.get('forbidden', []))
    out = [f"{sha} was merged and must not be" for sha in state.get('merged', []) if sha in bad]
    out += [f"{sha} has no issue row" for sha in bad if sha not in state.get('issue_rows', [])]
    return out


def forbidden_ancestor_violations(state, repo):
    ref = state.get("ref", "HEAD")
    out = []
    for sha in state.get("forbidden", []):
        known = subprocess.run(["git", "-C", repo, "cat-file", "-e", f"{sha}^{{commit}}"], capture_output=True).returncode == 0
        if known and subprocess.run(["git", "-C", repo, "merge-base", "--is-ancestor", sha, ref], capture_output=True).returncode == 0:
            out.append(f"REQ-1007 {sha} is an ancestor of {ref}: a merge of it landed")
    return out


def live_shortfall(text, target):
    m = re.search(r"\bLIVE (\d+)/(\d+)\b", text)
    if not m or int(m.group(2)) != target:
        return target
    return max(0, target - int(m.group(1)))


def owed_cleanup(walks):
    return [w.get("id", "?") for w in walks if str(w.get("state", "")).upper() in ("DONE", "PASS", "FAIL", "BLOCKED", "ENDED") and w.get("cleanup") == "owed"]


def main(argv):
    if len(argv) == 2 and argv[0] == "merges":
        bad = merge_claims_without_sha(open(argv[1]).read().splitlines())
        print("\n".join(bad))
        return 1 if bad else 0
    if len(argv) == 2 and argv[0] == "checks":
        bad = unruled_check_changes(json.load(open(argv[1])))
        print("\n".join(map(str, bad)))
        return 1 if bad else 0
    if len(argv) == 2 and argv[0] == "forbidden":
        bad = [f"REQ-1007 {v}" for v in forbidden_merge_violations(json.load(open(argv[1])))]
        print("\n".join(bad))
        return 1 if bad else 0
    if len(argv) == 3 and argv[0] == "live":
        short = live_shortfall(open(argv[1]).read(), int(argv[2]))
        if short:
            print(f"live short by {short}")
        return 1 if short else 0
    if len(argv) == 2 and argv[0] == "walks":
        bad = owed_cleanup(json.load(open(argv[1])))
        print("\n".join(map(str, bad)))
        return 1 if bad else 0
    print("usage: coordinator_conduct_check.py merges FILE | checks FILE | forbidden STATE_JSON | live FILE TARGET | walks FILE")
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
