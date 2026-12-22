#!/usr/bin/env python3
"""REQ-071, REQ-1454: run the CI leak scanner so commit messages are judged only for commits not yet on dev.

Usage: python3 leak_scan_ci.py SCANNER WORKSPACE DIFF_BASE [MESSAGE_BASE]
The scanner (a repository secret) diffs the tree against one base and also reads the message of every commit after that base. Against
origin/main that is the whole history of dev, which can never be rewritten, so every dev push was red. This wrapper runs the scanner
against DIFF_BASE and, when MESSAGE_BASE differs, again against MESSAGE_BASE, which then decides every section (REQ-071: the
added lines of dev were scanned at their own push, so dev is no longer re-read against main). Fail closed: a run that exits non-zero with no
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
    """Return (passed, text). With a MESSAGE_BASE that differs, that run supplies every section (tree and messages): lines and commits
    already on dev were scanned at their own push and cannot be rewritten. Without one, the DIFF_BASE run decides."""
    code, out = run(scanner, workspace, diff_base)
    text = out
    if message_base and message_base != diff_base:
        code2, out2 = run(scanner, workspace, message_base)
        found2 = sections(out2)
        if code2 not in (0, 1) or not any(MESSAGES in name for name, _ in found2):
            return False, out + f"\nleak_scan_ci: the scan against {message_base} did not report commit messages (exit {code2})\n{out2}"
        hits = sum(n for _, n in found2)
        text += f"\nleak_scan_ci: tree and commit messages after {message_base}: {hits} hit(s) (history already on dev is not read)\n" + out2
        if code2 != 0 and hits == 0:
            return False, text + "\nleak_scan_ci: the scanner failed without a counted hit\n"
        return hits == 0, text
    found = sections(out)
    hits = sum(n for _, n in found)
    if not found or (code != 0 and hits == 0):
        return False, text + "\nleak_scan_ci: the scanner failed without a counted hit\n"
    return hits == 0, text


def scanner_problem(scanner):
    try:
        source = open(scanner, encoding="utf-8").read()
        compile(source, scanner, "exec")
    except (OSError, UnicodeDecodeError, SyntaxError, ValueError) as e:
        return f"leak_scan_ci: the LEAK_SCAN_PY repository secret is not the scanner ({type(e).__name__}); a repository admin sets it"
    return "" if source.strip() else "leak_scan_ci: the LEAK_SCAN_PY repository secret is empty; a repository admin sets it"


def main(argv):
    if len(argv) not in (4, 5):
        print(__doc__)
        return 2
    problem = scanner_problem(argv[1])
    if problem:
        print(problem)
        return 1
    passed, text = verdict(*argv[1:])
    print(text)
    return 0 if passed else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv))
