#!/usr/bin/env python3
import re
import sys
from datetime import datetime, timezone

DUE = re.compile(r"^(?P<id>\S+)\s+due\s+(?P<h>\d{2}):(?P<m>\d{2})Z\b")


def overdue(lines, now):
    out = []
    for line in lines:
        m = DUE.match(line.strip())
        if m and (int(m["h"]), int(m["m"])) < (now.hour, now.minute):
            out.append(m["id"])
    return out


def main(argv):
    lines = open(argv[0]).read().splitlines() if argv else sys.stdin.read().splitlines()
    late = overdue(lines, datetime.now(timezone.utc))
    print("\n".join("OVERDUE " + i for i in late))
    return 1 if late else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
