#!/usr/bin/env python3
"""REQ-072 check: a walk report must hold one line per App mode, each with a RAG result and a screenshot file.

Usage: python3 scripts/walk_mode_report_check.py REPORT [--shots DIR]
A line counts for a mode when it names the mode, a result (PASS, FAIL, AMBER, BLOCKED) and a .png. With --shots, the .png must exist
in DIR. Exit 1 lists every mode with no such line."""
import argparse
import os
import re
import sys

MODES = ["Explore", "Ask", "Scenarios", "Plan", "Review", "Performance", "Accuracy", "Re-solve", "Edit form", "Alerts", "Impact",
         "Feedback", "Paging", "20+ columns", "RTL", "Owner Settings"]
RESULT = re.compile(r"\b(PASS|FAIL|AMBER|BLOCKED)\b")
SHOT = re.compile(r"([\w./-]+\.png)\b")


def missing_modes(report_text, shots_dir=None):
    held = set()
    for line in report_text.splitlines():
        result, shot = RESULT.search(line), SHOT.search(line)
        if not (result and shot):
            continue
        if shots_dir and not os.path.exists(os.path.join(shots_dir, os.path.basename(shot.group(1)))):
            continue
        held.update(mode for mode in MODES if mode.lower() in line.lower())
    return [mode for mode in MODES if mode not in held]


def main(argv=None):
    parser = argparse.ArgumentParser()
    parser.add_argument("report")
    parser.add_argument("--shots")
    args = parser.parse_args(argv)
    with open(args.report, encoding="utf-8") as f:
        gone = missing_modes(f.read(), args.shots)
    for mode in gone:
        print(f"REQ-072: the walk report has no result with a screenshot for {mode}")
    return 1 if gone else 0


if __name__ == "__main__":
    sys.exit(main())
