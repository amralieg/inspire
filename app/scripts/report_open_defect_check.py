import re
import sys

OPEN = re.compile(r"\bopen (High|Critical)\b", re.IGNORECASE)
CONT = re.compile(r"\b[a-z]+\d+\w*\s+continues\b|\b(continues|continued by|dispatched)\b[:\s]+(?:to\s+)?[a-z]+\d+\w*", re.IGNORECASE)


def violations(text):
    return [n for n, line in enumerate(text.splitlines(), 1) if OPEN.search(line) and not CONT.search(line)]


def main(argv):
    bad = 0
    for path in argv:
        with open(path) as fh:
            for n in violations(fh.read()):
                print(f"{path}:{n}: open High/Critical defect without continuing builder or dispatch")
                bad = 1
    return bad


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
