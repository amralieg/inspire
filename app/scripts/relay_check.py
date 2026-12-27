import pathlib
import re
import subprocess
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from conduct_common import sha

SHA = sha()
SWEEP_BEAT = r"(?m)^\W*(?:C\d+\s+)?sweep\b"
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
    "req1435": {
        "trigger": r"blocked by Discover|still in Live Preview",
        "needs": [("the rerun walk", r"rerun\s+\S+"), ("the run ids it waits on", r"\bruns?\s*[:#]?\s*\d{5,}"), ("the D-33 cleanup", r"D-33")],
    },
    "req1436": {
        "trigger": r"stray\b",
        "needs": [("the stray run id", r"\bbuild\s*[:#]?\s*\d{5,}"), ("the cancel or its end", r"cancel(?:l?ed)?|ended|stopped"), ("the D-33 cleanup", r"D-33")],
    },
    "req1397": {
        "trigger": SWEEP_BEAT,
        "needs": [("the sweep time", r"\b\d{1,2}:\d{2}Z"), ("the closed sessions", r"\bclosed\b"), ("the dispatched sessions", r"\bdispatched\b")],
    },
    "req1399": {
        "trigger": SWEEP_BEAT + r"[\s\S]*(?-i:\bWAITING\b)",
        "needs": [("the branch and sha", r"\S+\s*@\s*[0-9a-f]{7,40}"), ("the run id", r"\b\d{5,}\b"), ("the D-33 cleanup", r"D-33")],
    },
    "req1439": {
        "trigger": r"chip answer|\bB01b\b",
        "needs": [("the MVP build run ids", r"\bbuilds?\s*[:#]?\s*\d{5,}"), ("the walk to run after", r"\bafter\b[^\n]*\bend"), ("the D-33 cleanup", r"D-33")],
    },
    "req1444": {
        "trigger": r"no activity since|\bhung\b|\bcoordinator\s+\S+\s+(?:is\s+)?stalled\b",
        "needs": [("the successor session", r"\b(?:created|successor)\s+\S+"), ("the archived session", r"\barchived\b"), ("the heartbeat cron live", r"heartbeat[^\n]*\blive\b")],
    },
    "req1400": {
        "trigger": r"\bwalk\w*[^\n]*WAITING|WAITING[^\n]*\bwalk\w*",
        "needs": [("the branch and sha", r"\S+\s*@\s*[0-9a-f]{7,40}"), ("the run ids", r"\b\d{5,}\b"), ("the D-33 cleanup", r"D-33")],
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
