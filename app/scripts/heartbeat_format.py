#!/usr/bin/env python3
"""REQ-702 / REQ-750: check a heartbeat or status reply to the owner.

Rules (owner's words): every ETA is a UTC clock time ("ETA DONE 18:40Z"), with the previous time and the reason when it moved; never "120m";
never a bare "ETA unknown" (an unknown ETA names the missing input and the UTC time it will be known). The reply has a "Yet to come" row listing each unfinished feature or bug with a planned UTC time and the planned live run time.
Usage: python3 scripts/heartbeat_format.py REPLY.md [--unfinished ID,ID]   (exit 1 and one problem per line when the reply breaks a rule)
"""
import re
import sys

CLOCK = r"\d{1,2}:\d{2}Z"
ETA = re.compile(r"\bETA\b[^|\n]*", re.I)
MINUTES = re.compile(r"\b\d+\s*(?:m|min|mins|minutes|h|hrs?|hours)\b|<minutes", re.I)
UNKNOWN = re.compile(r"\bunknown\b", re.I)
MOVED = re.compile(r"\b(moved|was|previous|prev)\b", re.I)


def eta_problems(text):
    """Problems with every ETA mention in `text` (a line may hold one)."""
    out = []
    for line in text.splitlines():
        for m in ETA.finditer(line):
            seg = m.group(0)
            if UNKNOWN.search(seg) and not (re.search(CLOCK, seg) and re.search(r"\bmissing\b", seg, re.I)):
                out.append(f"ETA unknown: {seg.strip()}")
            elif MINUTES.search(seg):
                out.append(f"ETA in a duration, not a UTC clock time: {seg.strip()}")
            elif not re.search(CLOCK, seg):
                out.append(f"ETA without a UTC clock time: {seg.strip()}")
            elif len(re.findall(CLOCK, seg)) > 1 and not MOVED.search(seg):
                out.append(f"ETA moved without the reason: {seg.strip()}")
    return out


def check_reply(text, unfinished=(), live_run=True):
    """All problems with a heartbeat reply: the ETA rules, a 'Yet to come' row that carries a UTC time and a live run time, and every unfinished id named in it."""
    out = eta_problems(text)
    rows = [l for l in text.splitlines() if re.search(r"yet to come", l, re.I)]
    if not rows:
        out.append("no 'Yet to come' row")
    elif not any(re.search(CLOCK, l) for l in rows):
        out.append("'Yet to come' row has no planned UTC time")
    elif live_run:
        out += yet_to_come_problems(text)
    out += [f"unfinished {i} is not listed in the 'Yet to come' row" for i in unfinished if not any(i in l for l in rows)]
    return out


def yet_to_come_problems(text):
    """Every 'Yet to come' row carries a planned UTC time and a planned live run time."""
    out = []
    for l in text.splitlines():
        if re.search(r"yet to come", l, re.I) and not (len(re.findall(CLOCK, l)) >= 2 and re.search(r"live run\b[^|\n]*" + CLOCK, l, re.I)):
            out.append(f"'Yet to come' row lacks a planned UTC time and a planned live run time: {l.strip()}")
    return out


RC_ETA_LINE = re.compile(r"RC ETA: \d{2}:\d{2}Z / features open \d+/\d+ / Critical \d+ / High \d+ / basis: \S.*")

MEASURED = (
    ("measured ETA from rate", r"\bETA\b.*\d.*\brate\b|\brate\b.*\d.*\bETA\b"),
    ("measured disk", r"\bdisk\b\D{0,20}\d"),
    ("measured family burn per hour", r"\bburn\b\D{0,20}\$?\d+(\.\d+)?\s*/\s*h"),
)


def missing_sections(text):
    out = [f"beat lacks {name}" for name, rx in (("features", r"\bfeatures?\b"), ("RC ETA", r"\bRC ETA\b")) if not re.search(rx, text, re.I)]

    for n, line in enumerate(text.splitlines(), 1):
        if re.match(r"\s*(beat|heartbeat)\b", line, re.I):
            miss = [k for k, rx in MEASURED if not re.search(rx, line, re.I)]
            if miss:
                out.append(f"REQ-0811 line {n}: beat missing {', '.join(miss)}")
    return out + [f"REQ-0857 malformed RC ETA line: {l.strip()}" for l in text.splitlines() if l.strip().startswith("RC ETA") and not RC_ETA_LINE.fullmatch(l.strip())]


def main(argv):
    if len(argv) not in (1, 3) or (len(argv) == 3 and argv[1] != "--unfinished"):
        print(__doc__)
        return 2
    text = open(argv[0], encoding="utf-8").read()
    problems = check_reply(text, [i for i in argv[2].split(",") if i] if len(argv) == 3 else ())
    print("\n".join(problems))
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
