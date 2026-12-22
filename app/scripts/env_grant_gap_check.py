import re
import sys


PATTERN = re.compile(r"(?:lacks|missing|requires)\s+(?:privilege\s+)?([A-Z][A-Z ]+?)\s+on\s+(\S+)", re.I)


def grant_gaps(errors):
    return [f"{m.group(1).upper()} on {m.group(2)}" for e in errors for m in PATTERN.finditer(e)]


if __name__ == "__main__":
    import json
    bad = grant_gaps(json.load(open(sys.argv[1], encoding="utf-8")))
    print("\n".join(bad) or "OK")
    sys.exit(1 if bad else 0)
