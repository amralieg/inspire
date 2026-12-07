#!/usr/bin/env python3
"""Coordinator 47 hourly heartbeat. Counts come from git and my-uae, never memory.
usage: heartbeat.py --builders "LEDGER 2/7, ..." --eta-green "..." --eta-full "..." --cost "..."
Features = product REQ rows (WS-LEDGER working copy if pushed, else the public ledger on the integration lane), in scope = not OUT/SUPERSEDED, done = DONE/LIVE-PASS.
Bugs = coordinator work rows of bug type (BUG, REDO, CI, INT, OPS) done = DONE/MERGED, plus red tests on the latest integration CI run."""
import argparse, collections, json, os, re, subprocess, glob
ap = argparse.ArgumentParser()
for k in ("builders", "eta-green", "eta-full", "cost", "agents"): ap.add_argument("--" + k, default="?")
a = ap.parse_args()
H = os.path.expanduser("~"); OPS = f"{H}/workspace/inspire-ops"; INS = f"{H}/workspace/inspire"
sh = lambda c: subprocess.run(c, shell=True, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True).stdout
sh(f"git -C {OPS} fetch -q origin; git -C {INS} fetch -q origin")
# features
src = "state/c47-ledger:coord47/ws/req_working.md"
txt = sh(f"git -C {OPS} show origin/{src}")
if "| REQ-" not in txt:
    lane = "lane/c47_integ30"; src = f"inspire {lane}:app/docs/requirements/ledger.md"
    txt = sh(f"git -C {INS} show origin/{lane}:app/docs/requirements/ledger.md")
states = collections.Counter()
for l in txt.splitlines():
    if l.startswith(("| REQ-", "| D-")) and not l.startswith("| D-C47"):
        c = [x.strip() for x in l.split("|")]
        st = next((x.split()[0].rstrip(":,") for x in c[3:6] if x and re.match(r"(OPEN|BUILDING|LOCAL|DEV|DONE|LIVE-PASS|BLOCKED|OUT|SUPERSEDED|INT\d?|REOPENED|HANDOFF|DEV-\w+)\b", x)), "?")
        states[st] += 1
inscope = sum(v for k, v in states.items() if k not in ("OUT", "SUPERSEDED"))
fdone = states["DONE"] + states["LIVE-PASS"]
# work ledger
work = sh(f"git -C {OPS} show origin/state/coord47:coord47/ledger.md")
rows = [[x.strip() for x in l.split(" | ")] for l in work.splitlines() if l.startswith("| C47-")]
bugrows = [r for r in rows if re.match(r"\| C47-(BUG|REDO|CI|INT|OPS)", r[0])]
bdone = sum(r[4] in ("DONE", "MERGED") for r in bugrows)
wstat = collections.Counter(r[4] for r in rows)
blocked = [r for r in rows if r[4] == "BLOCKED"]
# latest integration CI
runs = [json.loads(l) for l in open(f"{OPS}/coord47/ci/runs.jsonl")]
full = [r for r in runs if r["tasks"] >= 40]
ci = "no full run"
if full:
    r = full[-1]
    st = json.loads(sh(f"databricks jobs get-run {r['run_id']} -p my-uae -o json") or "{}")
    tasks = st.get("tasks", [])
    c = collections.Counter((t["state"].get("result_state") or t["state"]["life_cycle_state"]) for t in tasks)
    ci = f"run {r['run_id']} on {r['sha'][:8]} ({r['label']}): " + ", ".join(f"{k} {v}" for k, v in sorted(c.items()))
# escalations
dec = f"{H}/c47/amr_decisions.jsonl"
answered = {json.loads(l)["id"] for l in open(dec)} if os.path.exists(dec) else set()
esc = [x for x in ("TRI", "BUG-03", "OPS-03", "WALK-B1", "CI-02") if x not in answered]
print(f"| | Item | Status |\n|---|---|---|")
print(f"| 🟡 | Features done / total | {fdone} / {inscope} in-scope REQ rows (source {src}); by state: " + ", ".join(f"{k} {v}" for k, v in states.most_common()) + " |")
print(f"| 🟡 | Bugs done / total | {bdone} / {len(bugrows)} bug work rows; latest integration CI: {ci} |")
print(f"| 🟡 | Work ledger | " + " · ".join(f"{v} {k}" for k, v in wstat.most_common()) + " |")
print(f"| 🟢 | Agents running | {a.agents}; builders {a.builders} |")
print(f"| 🟡 | ETA integration green + deployed | {a.eta_green} |")
print(f"| 🟡 | ETA 100% done | {a.eta_full} |")
print(f"| ⚪ | Cost | {a.cost} |")
print(f"| 🔴 | Escalations waiting on Amr | " + (", ".join(esc) if esc else "none") + " — answer with `! bash ~/c47/scripts/amr_decide.sh list` then `! bash ~/c47/scripts/amr_decide.sh <ID> <choice>` |")
