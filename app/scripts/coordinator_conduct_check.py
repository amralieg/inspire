#!/usr/bin/env python3
import json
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


def features_closed_violations(state):
    need = state.get('features_required', 2)
    if state.get('now', '') < state.get('features_due', '') or state.get('features_closed', 0) >= need or state.get('reason_recorded'):
        return []
    return [f"{state.get('features_closed', 0)} of {need} features closed by {state.get('features_due')}, no reason recorded"]


def gate_unrun(state):
    return [f"gate {g.get('name')} was not run" for g in state.get('gates', []) if g.get('required') and not g.get('run_at')]


def merge_violations(state):
    now = state.get('now', '')
    return [f"{b.get('name')} is DONE with clean CI, due {b.get('due')}, and not merged with an ls-remote SHA"
            for b in state.get('branches', [])
            if b.get('done') and b.get('ci_clean') and b.get('due', '') < now and not (b.get('merged') and b.get('ls_remote'))]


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
    if len(argv) == 2 and argv[0] == "state":
        state = json.load(open(argv[1]))
        bad = [f"REQ-1002 {v}" for v in features_closed_violations(state)]
        bad += [f"REQ-1005 {v}" for v in gate_unrun(state)]
        bad += [f"REQ-1006 REQ-1012 REQ-1034 {v}" for v in merge_violations(state)]
        print("\n".join(bad))
        return 1 if bad else 0
    print("usage: coordinator_conduct_check.py merges FILE | checks FILE | forbidden STATE_JSON | state STATE_JSON")
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
