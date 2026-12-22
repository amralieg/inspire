import re
import sys

NEEDS = {
    "measured ETA from rate": re.compile(r"\bETA\b.*\d.*\brate\b|\brate\b.*\d.*\bETA\b", re.IGNORECASE),
    "measured disk": re.compile(r"\bdisk\b\D{0,20}\d", re.IGNORECASE),
    "measured family burn per hour": re.compile(r"\bburn\b\D{0,20}\$?\d+(\.\d+)?\s*/\s*h", re.IGNORECASE),
}
ETA_MOVE = re.compile(r"\bETA\s+(moved|move|slipped|shifted|changed)\b", re.IGNORECASE)
CAUSE = re.compile(r"\b(cause|because|due to)\b", re.IGNORECASE)


def violations(text):
    found = []
    for n, line in enumerate(text.splitlines(), 1):
        if re.match(r"\s*(beat|heartbeat)\b", line, re.IGNORECASE):
            missing = [k for k, p in NEEDS.items() if not p.search(line)]
            if ETA_MOVE.search(line) and not CAUSE.search(line):
                missing.append("cause of the ETA move")
            if missing:
                found.append((n, ", ".join(missing)))
    return found


def main(argv):
    bad = 0
    for path in argv:
        with open(path) as fh:
            for n, miss in violations(fh.read()):
                print(f"{path}:{n}: beat missing {miss}")
                bad = 1
    return bad


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
