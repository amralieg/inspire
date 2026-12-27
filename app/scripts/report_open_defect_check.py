import re

OPEN = re.compile(r"\bopen (High|Critical)\b", re.IGNORECASE)
CONT = re.compile(r"\b[a-z]+\d+\w*\s+continues\b|\b(continues|continued by|dispatched)\b[:\s]+(?:to\s+)?[a-z]+\d+\w*", re.IGNORECASE)


def violations(text):
    return [f"REQ-0815 line {n}: open High/Critical defect names no continuing builder or dispatch" for n, line in enumerate(text.splitlines(), 1) if OPEN.search(line) and not CONT.search(line)]
