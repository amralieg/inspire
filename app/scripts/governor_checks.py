#!/usr/bin/env python3
import re
import subprocess
import sys

LEDGER = "app/docs/requirements/ledger.md"
ROW_ID = re.compile(r"^\+\|\s*((?:REQ|D)-[\w-]+)\s*\|")


def git(repo, *args):
    p = subprocess.run(["git", "-C", repo, *args], capture_output=True, text=True)
    return p.stdout if p.returncode == 0 else ""


def done_since(repo, since, kind="feature", counts=()):
    seen = []
    for line in git(repo, "log", f"--since={since}", "-p", "--format=", "--", LEDGER).splitlines():
        m = ROW_ID.match(line)
        if m and "| DONE |" in line and f"| {kind} |" in line and m.group(1) not in seen:
            seen.append(m.group(1))
    return seen + [c for c in counts if c not in seen]


def feature_deadline(repo, since, minimum=1):
    done = done_since(repo, since)
    return {"met": len(done) >= minimum, "done": done, "missing": max(0, minimum - len(done))}


def clean_merges(repo, since, remote="origin"):
    remote_shas = {l.split()[0] for l in git(repo, "ls-remote", remote).splitlines() if l.strip()}
    out = []
    for sha in git(repo, "log", "--merges", f"--since={since}", "--format=%H").split():
        if git(repo, "diff", "--check", f"{sha}^1", sha) == "" and any(r == sha for r in remote_shas):
            out.append(sha)
    return out


def stopped_builders(before, after):
    live = {r["path"] for r in after if r.get("live")}
    return [r["path"] for r in before if r.get("live") and r["path"] not in live]


def red_decision(branch_reds, dev_reds):
    new = sorted(set(branch_reds) - set(dev_reds))
    return {"action": "quote" if new else "merge", "quote": new}


INFRA = re.compile(r"cluster|quota|throttl|timeout|unavailable|internal error|resource_does_not_exist|connection|permission", re.I)


def classify_runs(runs):
    kinds = []
    for r in runs:
        infra = r.get("tasks_ran", 0) == 0 or bool(INFRA.search(r.get("state_message", "")))
        kinds.append("infra" if infra else "test")
    infra_n = kinds.count("infra")
    return {"kinds": kinds, "verdict": "infra" if infra_n else "test", "move_compares": infra_n > 0}


def report_closes(report):
    if not re.search(r"\bDONE\b", report):
        return []
    return sorted({m.group(1) for m in re.finditer(r"(REQ-[\w-]+)[^()]*\bPASS\b", report)})


def blocked_relay(report, blocker):
    if "BLOCKED" not in report:
        return {}
    return {"close": True, "redispatch_without": blocker if blocker.lower() in report.lower() else ""}


def waiting_followups(report):
    if "WAITING" not in report:
        return []
    return ["record", "close"] + [f"follow up {m}" for m in re.findall(r"\bR\d+\b", report)]


def waiting_on_run(report):
    run = re.search(r"installer run\s+(\d+)", report)
    br = re.search(r"branch\s+(\S+)\s+([0-9a-f]{7,40})", report)
    return {"run": run.group(1) if run else "", "branch": br.group(1) if br else "", "sha": br.group(2) if br else "", "complete": bool(run and br)}


def relay_chores(reports):
    out = []
    for r in reports:
        if "DONE" in r:
            out += ["record", "archive"]
        elif "WAITING" in r:
            out += ["record"]
    return out + (["refill"] if out else [])


def idle_unadopted(sessions, limit_s=900):
    return [s["name"] for s in sessions if s.get("idle_s", 0) > limit_s and s.get("decision") not in ("adopt", "close")]


if __name__ == "__main__":
    r = feature_deadline(sys.argv[1], sys.argv[2])
    print("\n".join(r["done"]))
    sys.exit(0 if r["met"] else 1)
