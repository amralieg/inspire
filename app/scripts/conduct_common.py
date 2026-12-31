import re
import sys

RUN_ID = re.compile(r"\b\d{8,}\b")
CLOCK = re.compile(r"\b\d{2}:\d{2}Z\b")


def flagged(text, start, end, bad):
    inside = False
    out = []
    for num, line in enumerate(text.splitlines(), 1):
        if re.search(start, line, re.I):
            inside = True
        elif re.search(end, line, re.I):
            inside = False
        elif inside and re.search(bad, line, re.I):
            out.append((num, "forbidden while the window is open"))
    return out


def sha(n=7):
    return rf"\b(?:(?=[0-9a-f]*[a-f])[0-9a-f]{{{n},40}}|[0-9]{{12,40}})\b"


VIEWPORTS = ("1440x900", "1280x800")
SEVERITIES = ("Critical", "High", "Medium", "Low", "Very Low")


def lacking(text, row, status, required, why):
    return [(n, why) for n, line in enumerate(text.splitlines(), 1)
            if re.search(row, line, re.I) and re.search(status, line, re.I) and not all(re.search(r, line, re.I) for r in required)]


def run_cli(violations):
    bad = [(path, num, why) for path in sys.argv[1:] for num, why in violations(open(path, encoding="utf-8", errors="replace").read())]
    print("\n".join(f"{p}:{n}: {w}" for p, n, w in bad))
    sys.exit(1 if bad else 0)
