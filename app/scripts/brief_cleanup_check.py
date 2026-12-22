import re
import sys

CLEANUP_LINE = re.compile(r"delete\s+what\s+you\s+created\s+before\s+you\s+report\s+DONE", re.IGNORECASE)


def missing_cleanup_line(text):
    return CLEANUP_LINE.search(text) is None


def main(paths):
    bad = [p for p in paths if missing_cleanup_line(open(p, encoding="utf-8").read())]
    for p in bad:
        print(f"{p}: brief lacks the cleanup line (REQ-1191)")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
