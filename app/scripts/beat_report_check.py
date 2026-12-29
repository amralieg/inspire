import re

NEEDS = {
    "measured ETA from rate": re.compile(r"\bETA\b.*\d.*\brate\b|\brate\b.*\d.*\bETA\b", re.IGNORECASE),
    "measured disk": re.compile(r"\bdisk\b\D{0,20}\d", re.IGNORECASE),
    "measured family burn per hour": re.compile(r"\bburn\b\D{0,20}\$?\d+(\.\d+)?\s*/\s*h", re.IGNORECASE),
}


def violations(text):
    found = []
    for n, line in enumerate(text.splitlines(), 1):
        if re.match(r"\s*(beat|heartbeat)\b", line, re.IGNORECASE):
            missing = [k for k, p in NEEDS.items() if not p.search(line)]
            if missing:
                found.append((n, ", ".join(missing)))
    return found
