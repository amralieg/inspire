#!/usr/bin/env python3
import re
import sys

import walk_fail_dispatch_guard
import walk_report_check

SHA = re.compile(r"\b[0-9a-f]{7,40}\b")


def merge_claims_without_sha(lines):
    return [l for l in lines if re.search(r"\bmerged\b", l, re.I) and not SHA.search(l)]


def main(argv):
    if len(argv) == 2 and argv[0] == "merges":
        bad = merge_claims_without_sha(open(argv[1]).read().splitlines())
        print("\n".join(bad))
        return 1 if bad else 0
    if len(argv) >= 2 and argv[0] == "walkfail":
        bad = [(p, n, why) for p in argv[1:] for n, why in walk_fail_dispatch_guard.violations(open(p, encoding="utf-8", errors="replace").read())]
        print("\n".join(f"{p}:{n}: {why}" for p, n, why in bad))
        return 1 if bad else 0
    if len(argv) >= 2 and argv[0] == "walkreport":
        return max(walk_report_check.main(["walk_report_check", p]) for p in argv[1:])
    print("usage: coordinator_conduct_check.py merges FILE | walkfail FILE... | walkreport FILE...")
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
