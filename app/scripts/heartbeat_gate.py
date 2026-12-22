#!/usr/bin/env python3
import argparse
import re
import sys
from datetime import datetime

MAX_GAP_MIN = 15
NEED = {
    "features": re.compile(r"features?\s+done\s*:?\s*\d+\s*/\s*\d+", re.I),
    "bugs": re.compile(r"bugs?\s+fixed\s*:?\s*\d+\s*/\s*\d+", re.I),
    "eta": re.compile(r"\bETA\b\s*:?\s*\S+", re.I),
}


def missing_fields(text):
    return [k for k, rx in NEED.items() if not rx.search(text)]


def late_gaps(stamps, max_min=MAX_GAP_MIN):
    ts = sorted(datetime.fromisoformat(s.replace("Z", "+00:00")) for s in stamps)
    return [(a.isoformat(), b.isoformat()) for a, b in zip(ts, ts[1:]) if (b - a).total_seconds() > max_min * 60]


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--file")
    ap.add_argument("--times", nargs="*", default=[])
    a = ap.parse_args(argv)
    bad = []
    if a.file:
        bad += ["missing " + k for k in missing_fields(open(a.file, encoding="utf-8").read())]
    bad += [f"gap {x} -> {y}" for x, y in late_gaps(a.times)]
    print("\n".join(bad) or "OK")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
