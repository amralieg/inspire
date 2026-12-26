#!/usr/bin/env python3
import re
import sys

from conduct_common import sha

SHA = re.compile(sha())


def merge_claims_without_sha(lines):
    return [l for l in lines if re.search(r"\bmerged\b", l, re.I) and not SHA.search(l)]


def main(argv):
    if len(argv) == 2 and argv[0] == "merges":
        bad = merge_claims_without_sha(open(argv[1]).read().splitlines())
        print("\n".join(bad))
        return 1 if bad else 0
    print("usage: coordinator_conduct_check.py merges FILE")
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
