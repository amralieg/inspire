import argparse
import re
import sys
from pathlib import Path

RESULT = re.compile(r"^(REQ-\d+)\s+(BLOCKED|FAIL)\b")
CLOSED = re.compile(r"re-?queued|superseded", re.IGNORECASE)


def violations(text, name="walk"):
    out = []
    for n, line in enumerate(text.splitlines(), 1):
        m = RESULT.match(line)
        if m and not CLOSED.search(line):
            out.append(f"{name}:{n}: {m.group(1)} {m.group(2)} without a re-queue")
    return out


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("paths", nargs="+")
    found = []
    for p in ap.parse_args(argv).paths:
        path = Path(p)
        for f in sorted(path.rglob("*.md")) if path.is_dir() else [path]:
            found += violations(f.read_text(), str(f))
    for line in found:
        print(f"WALK VIOLATION: {line}")
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main())
