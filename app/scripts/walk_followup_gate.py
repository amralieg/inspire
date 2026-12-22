#!/usr/bin/env python3
"""REQ-1105: a relayed walk run that FAILED, or a noeffect run that ended SUCCESS, names the follow-up walk that reads it.

  walk_followup_gate.py --report REPORT.txt

A line naming a walk id with FAILED, or with noeffect and SUCCESS, and no `-> walk<id>` follow-up is printed as
`VIOLATION line <n>`; exit 1. Otherwise exit 0.
"""
import argparse
import re
import sys

WALK = re.compile(r"\bwalk\d+\w*\b")
FOLLOWUP = re.compile(r"->\s*walk\d+\w*\b")


def violations(report):
    found = []
    for n, line in enumerate(report.splitlines(), 1):
        if not WALK.search(line):
            continue
        failed = re.search(r"\bFAILED\b", line)
        noeffect_green = re.search(r"\bnoeffect\b", line, re.IGNORECASE) and re.search(r"\bSUCCESS\b", line)
        if (failed or noeffect_green) and not FOLLOWUP.search(line):
            found.append((n, "walk run %s names no follow-up walk (-> walk<id>) that diagnoses or reads it"
                          % ("FAILED" if failed else "noeffect SUCCESS")))
    return found


def main(argv):
    ap = argparse.ArgumentParser()
    ap.add_argument("--report", required=True)
    a = ap.parse_args(argv)
    found = violations(open(a.report).read())
    for n, why in found:
        print("VIOLATION line %d %s" % (n, why))
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
