import re
import subprocess
import sys

SHA = r"\b(?=[0-9a-f]*[a-f])[0-9a-f]{7,40}\b"
RULES = {
    "req1011": {
        "trigger": r"judged not caused|not caused by|merge",
        "needs": [("a dev CI run id", r"\brun(?:\s*id)?\s*[:#]?\s*\d{5,}"), ("the failing test line", r"\bline\s*\d+|\.\w+:\d+")],
        "when": r"judged not caused|not caused by",
        "forbid": [("moves the 3000 ms bar", r"(?:rais|lower|mov|bump|chang|relax)\w*[^.\n]{0,40}3000\s*ms")],
    },
    "req1141": {
        "trigger": r"no code change",
        "needs": [("the fix sha", SHA), ("the branch it is on", r"origin/\w+|\bdev\b")],
        "ancestry": True,
    },
    "req1163": {
        "trigger": r"already[- ]done",
        "needs": [("the fix sha", SHA), ("the passing test count", r"\b\d+\s+passed")],
        "ancestry": True,
    },
    "req1304": {
        "trigger": r"\bPASS\b",
        "needs": [("the build", r"\bbuild\s+\S+"), ("the URL", r"https?://\S+"), ("both viewports", r"1440x900[^\n]*1280x800|1280x800[^\n]*1440x900")],
    },
    "req1315": {
        "trigger": r"\bBLOCKED\b",
        "needs": [("the session closed", r"\bclosed\b"), ("the re-dispatched session", r"re-?dispatch(?:ed)?\s+\S+")],
    },
    "req1320": {
        "trigger": r"\bWAITING\b",
        "needs": [("the relay recorded", r"\brecorded\b"), ("the session closed", r"\bclosed\b"), ("the follow-up walk", r"follow-?up\s+\S+"), ("the cleanup", r"clean(?:up|ed)")],
    },
    "req1322": {
        "trigger": r"WAITING on installer",
        "needs": [("the installer run id", r"\brun\s*[:#]?\s*\d{5,}"), ("the branch", r"\b(?:scratch|lane|fix)/\S+"), ("the branch sha", SHA)],
    },
    "req1344": {
        "trigger": r"\b(?:DONE|WAITING)\b",
        "needs": [("the relay recorded", r"\brecorded\b"), ("the session archived", r"\barchived\b"), ("the slot refilled", r"\brefilled\b")],
    },
    "req1355": {
        "trigger": r"\bidle\b",
        "needs": [("the session adopted or closed", r"\b(?:adopted|closed)\b"), ("the dev merge ETA", r"\bETA\s*\d{1,2}:\d{2}Z")],
    },
    "req1435": {
        "trigger": r"blocked by Discover|still in Live Preview",
        "needs": [("the rerun walk", r"rerun\s+\S+"), ("the run ids it waits on", r"\bruns?\s*[:#]?\s*\d{5,}"), ("the D-33 cleanup", r"D-33")],
    },
    "req1436": {
        "trigger": r"stray\b",
        "needs": [("the stray run id", r"\bbuild\s*[:#]?\s*\d{5,}"), ("the cancel or its end", r"cancel(?:l?ed)?|ended|stopped"), ("the D-33 cleanup", r"D-33")],
    },
    "req1438": {
        "trigger": r"\b(?:REAL|FLAKE)\b",
        "needs": [("the fix builder dispatched or the flake filed", r"dispatched|\bfiled\s+\S+"), ("the commit triaged", SHA)],
    },
    "req1439": {
        "trigger": r"chip answer|\bB01b\b",
        "needs": [("the MVP build run ids", r"\bbuilds?\s*[:#]?\s*\d{5,}"), ("the walk to run after", r"\bafter\b[^\n]*\bend"), ("the D-33 cleanup", r"D-33")],
    },
    "req1443": {
        "trigger": r"re-?appl(?:y|ies|ied)",
        "needs": [("the fix sha", SHA), ("the CI run id", r"\bCI\b[^\n]*\b\d{5,}"), ("the review", r"\breview(?:ed)?\b"), ("the merge", r"\bmerged\b")],
        "ancestry": True,
    },
    "req1444": {
        "trigger": r"no activity since|\bhung\b|stalled",
        "needs": [("the successor session", r"\b(?:created|successor)\s+\S+"), ("the archived session", r"\barchived\b"), ("the heartbeat cron live", r"heartbeat[^\n]*\blive\b")],
    },
    "req1456": {
        "trigger": r"\bCI jobs?\b|\bactive\b",
        "needs": [("the active count per profile", r"\bmy-[a-z]+\s*[:=]\s*\d+")],
        "forbid": [("a profile under 4 active jobs", r"\bmy-[a-z]+\s*[:=]\s*[0-3]\b(?!\d)")],
    },
    "req1459": {
        "trigger": r"\bbeat\b",
        "needs": [("the builder titles", r"builders?\s*:\s*\S+"), ("the builder count", r"\b\d+\s+builders?\b")],
        "forbid": [("more than 28 builders", r"\b(?:29|[3-9]\d|\d{3,})\s+builders?\b")],
    },
    "req1385": {
        "trigger": r'wizard walk|\\bW03\\b',
        "needs": [('both viewports', r'1440x900[^\\n]*1280x800|1280x800[^\\n]*1440x900'),('the cleanup', r'cleanup\\s+done|D-33')],
    },
    "req1389": {
        "trigger": r'cold load|\\d+(?:\\.\\d+)?\\s*s\\b[^\\n]*FAIL|FAIL[^\\n]*\\bms\\b',
        "needs": [('the slow endpoints', r'\\b(?:GET|POST)\\s+\\S+'),('the profiling or fix builder dispatched', r'dispatched|\\bfix/\\w+')],
    },
    "req1392": {
        "trigger": r'WAITING[^\\n]*install',
        "needs": [('the install run id', r'\\brun\\s*[:#]?\\s*\\d{5,}'),('the D-33 cleanup', r'D-33'),('the next step', r'\\bnext\\b')],
    },
    "req1395": {
        "trigger": r'cleanup\\s+(?:NOT\\s+)?done|\\bR02\\b',
        "needs": [('the branch and sha', r'\\S+\\s*@\\s*[0-9a-f]{7,40}|\\bon\\s+\\S+\\s+[0-9a-f]{7,40}')],
    },
    "req1397": {
        "trigger": r'\\bsweep\\b',
        "needs": [('the sweep time', r'\\b\\d{1,2}:\\d{2}Z'),('the closed sessions', r'\\bclosed\\b'),('the dispatched sessions', r'\\bdispatched\\b')],
    },
    "req1399": {
        "trigger": r'WAITING[^\\n]*\\bfix\\w+',
        "needs": [('the branch and sha', r'\\S+\\s*@\\s*[0-9a-f]{7,40}'),('the run id', r'\\b\\d{5,}\\b'),('the D-33 cleanup', r'D-33')],
    },
    "req1400": {
        "trigger": r'WAITING[^\\n]*\\bwalk\\w+',
        "needs": [('the branch and sha', r'\\S+\\s*@\\s*[0-9a-f]{7,40}'),('the run ids', r'\\b\\d{5,}\\b'),('the D-33 cleanup', r'D-33')],
    },
    "req1403": {
        "trigger": r'WAITING[^\\n]*\\bwalk\\w+',
        "needs": [('the branch and sha', r'\\S+\\s*@\\s*[0-9a-f]{7,40}'),('the run id', r'\\b\\d{5,}\\b'),('the resubmit or next step', r'resubmitted|\\bnext\\b')],
    },
}


def ancestor(sha, ref, repo="."):
    return subprocess.run(["git", "-C", repo, "merge-base", "--is-ancestor", sha, ref], capture_output=True).returncode == 0


def check(kind, text, ref=None, repo="."):
    if kind not in RULES:
        raise ValueError("unknown rule %s" % kind)
    rule = RULES[kind]
    if not re.search(rule["trigger"], text, re.I):
        return []
    out = []
    if re.search(rule.get("when", rule["trigger"]), text, re.I):
        out += ["missing " + label for label, rx in rule["needs"] if not re.search(rx, text, re.I)]
    out += [label for label, rx in rule.get("forbid", []) if re.search(rx, text, re.I)]
    if ref and rule.get("ancestry"):
        shas = re.findall(SHA, text)
        out += ["sha %s is not an ancestor of %s" % (s, ref) for s in shas if not ancestor(s, ref, repo)]
    return out


def main(argv):
    if len(argv) < 2 or (argv[1] != "all" and argv[1] not in RULES):
        print("usage: relay_check.py <all|%s> [ref] < text" % "|".join(RULES), file=sys.stderr)
        return 2
    text, ref = sys.stdin.read(), (argv[2] if len(argv) > 2 else None)
    bad = 0
    for kind in (RULES if argv[1] == "all" else [argv[1]]):
        for line in check(kind, text, ref):
            print("VIOLATION %s: %s" % (kind, line))
            bad = 1
    return bad


if __name__ == "__main__":
    sys.exit(main(sys.argv))
