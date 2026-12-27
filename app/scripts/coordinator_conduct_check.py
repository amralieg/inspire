#!/usr/bin/env python3
import json
import os
import re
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


FIX616_CLEAN_FILES = ("README.md", "submit_walk.py", "wait.sh", "walk616.mjs", "walk_job.py", "walk_task.sh", "walklib.mjs")


def fix616_clean_diff_problems(root):
    walk = os.path.join(root, "app", "scripts", "live_walk")
    out = [f"REQ-1007 fix616 clean diff file missing: {f}" for f in FIX616_CLEAN_FILES if not os.path.isfile(os.path.join(walk, f))]
    if os.path.isdir(os.path.join(root, "reports", "c73", "fix616_shots")):
        out.append("REQ-1007 fix616 screenshots were merged")
    return out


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
    print("usage: coordinator_conduct_check.py merges FILE | checks FILE | forbidden STATE_JSON")
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
