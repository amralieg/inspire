import re
import sys

REQUIRED = (
    ("ETA", re.compile(r"\bETA\b", re.I)),
    ("measured disk", re.compile(r"\bdisk\b", re.I)),
    ("burn including builders", re.compile(r"\bburn\b", re.I)),
)


def missing(beat: str) -> list:
    return [name for name, pattern in REQUIRED if not pattern.search(beat)]


def main(argv) -> int:
    text = sys.stdin.read() if len(argv) < 2 else open(argv[1], encoding="utf-8").read()
    absent = missing(text)
    if absent:
        print("beat is missing: " + ", ".join(absent))
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
