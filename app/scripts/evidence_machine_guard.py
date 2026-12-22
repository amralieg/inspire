#!/usr/bin/env python3
import re
import sys

PROFILE = re.compile(r"\bmy-(?:uae|gcp|adp|aws)\b")
LOCAL = re.compile(r"\b(?:ran|run|running|runs)\s+(?:it\s+)?(?:locally|on the mac|on my laptop)\b|\blocal (?:run|walk|suite|ci)\b|\bon the mac\b|\blocalhost\b", re.I)
COUNTING = re.compile(r"\b(?:evidence|walk|suite|ci run|rerun|test run)\b", re.I)


def violations(text):
    found = []
    for num, line in enumerate(text.splitlines(), 1):
        if not COUNTING.search(line):
            continue
        if LOCAL.search(line) and not PROFILE.search(line):
            found.append((num, "counting evidence ran locally, not on a serverless my-* profile"))
        elif re.search(r"\brun\s*[:#]?\s*\d{4,}\b", line, re.I) and not PROFILE.search(line):
            found.append((num, "counting run names no serverless my-* profile"))
    return found


if __name__ == "__main__":
    bad = [(path, num, why) for path in sys.argv[1:] for num, why in violations(open(path, encoding="utf-8", errors="replace").read())]
    print("\n".join(f"{p}:{n}: {w}" for p, n, w in bad))
    sys.exit(1 if bad else 0)
