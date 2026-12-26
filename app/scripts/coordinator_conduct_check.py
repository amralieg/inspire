#!/usr/bin/env python3
import json
import re
import sys
from datetime import datetime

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


def governor_07_violations(state):
    bad = [f"{b.get('branch')} fast-forwarded to dev without a full CI run on merge4green" for b in state.get('merge4green', []) if b.get('ff_dev') and not b.get('full_ci')]
    stamps = [datetime.fromisoformat(t) for t in state.get('beat_times', [])]
    bad += [f"beat gap {a.isoformat()} -> {b.isoformat()} over 30 minutes" for a, b in zip(stamps, stamps[1:]) if (b - a).total_seconds() > 1800]
    bad += [f"non-admin 403 on {e.get('path')} not logged" for e in state.get('non_admin_403s', []) if not e.get('logged')]
    return bad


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
    if len(argv) == 2 and argv[0] == "governor07":
        bad = [f"REQ-1282 {v}" for v in governor_07_violations(json.load(open(argv[1])))]
        print("\n".join(bad))
        return 1 if bad else 0
    print("usage: coordinator_conduct_check.py merges FILE | checks FILE | forbidden STATE_JSON | governor07 STATE_JSON")
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
