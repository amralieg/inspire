#!/usr/bin/env python3
"""REQ-071, REQ-1454: run the CI leak scanner so commit messages are judged only for commits not yet on dev.

Usage: python3 leak_scan_ci.py SCANNER WORKSPACE DIFF_BASE [MESSAGE_BASE]
The scanner (a repository secret) diffs the tree against one base and also reads the message of every commit after that base. Against
origin/main that is the whole history of dev, which can never be rewritten, so every dev push was red. This wrapper runs the scanner
against DIFF_BASE for the tree sections (added lines, untracked files, digit numbers: unchanged) and, when MESSAGE_BASE differs, runs it
again against MESSAGE_BASE and takes only the commit-message section from that run. Fail closed: a run that exits non-zero with no
counted hit, or whose output has no section at all, fails.
"""
import re
import subprocess
import sys

MESSAGES = "commit messages"
SECTION = re.compile(r"^(?P<name>\S.*?)(?::\s*(?P<count>\d+)(?: hit\(s\))?)$")


def sections(output):
    """[(name, count)] for each counted section header line of one scanner run; a hit detail line is indented."""
    found = []
    for line in output.splitlines():
        m = SECTION.match(line) if line and not line[0].isspace() else None
        if m:
            found.append((m.group("name"), int(m.group("count"))))
    return found


def run(scanner, workspace, base):
    p = subprocess.run([sys.executable, scanner, workspace, base], capture_output=True, text=True)
    return p.returncode, p.stdout + p.stderr


def verdict(scanner, workspace, diff_base, message_base=None):
    """Return (passed, text): the tree sections of the DIFF_BASE run plus the message section of the MESSAGE_BASE run."""
    code, out = run(scanner, workspace, diff_base)
    found = sections(out)
    tree_hits = sum(n for name, n in found if MESSAGES not in name)
    message_hits = sum(n for name, n in found if MESSAGES in name)
    counted = tree_hits + message_hits  # what the DIFF_BASE run itself counted, kept for the fail-closed check
    text = out
    if message_base and message_base != diff_base:
        code2, out2 = run(scanner, workspace, message_base)
        found2 = sections(out2)
        if code2 not in (0, 1) or not any(MESSAGES in name for name, _ in found2):
            return False, out + f"\nleak_scan_ci: the scan against {message_base} did not report commit messages (exit {code2})\n{out2}"
        message_hits = sum(n for name, n in found2 if MESSAGES in name)
        text += f"\nleak_scan_ci: commit messages after {message_base}: {message_hits} hit(s) (history already on dev is not read)\n" + out2
    if not found or (code != 0 and counted == 0):
        return False, text + "\nleak_scan_ci: the scanner failed without a counted hit\n"
    return tree_hits + message_hits == 0, text


def main(argv):
    if len(argv) not in (4, 5):
        print(__doc__)
        return 2
    passed, text = verdict(*argv[1:])
    print(text)
    return 0 if passed else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv))
