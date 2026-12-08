#!/usr/bin/env python3
"""Coordinator 49 hourly heartbeat. Counts come from git and my-uae, never memory.
usage: heartbeat.py --builders "LEDGER 2/7, ..." --eta-green "..." --eta-full "..." --cost "..."
Features = product REQ rows (WS-LEDGER working copy if pushed, else the public ledger on the integration lane), in scope = not OUT/SUPERSEDED, done = DONE/LIVE-PASS.
Bugs = coordinator work rows of bug type (BUG, REDO, CI, INT, OPS) done = DONE/MERGED, plus red tests on the latest integration CI run."""
import argparse, collections, json, os, re, subprocess, glob
ap = argparse.ArgumentParser()
for k in ("builders", "eta-green", "eta-full", "cost", "agents", "sessions", "nbuilders", "eta-moved"): ap.add_argument("--" + k, default="?")
a = ap.parse_args()
H = os.path.expanduser("~"); OPS = f"{H}/workspace/inspire-ops"; INS = f"{H}/workspace/inspire"
sh = lambda c: subprocess.run(c, shell=True, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True).stdout
sh(f"git -C {OPS} fetch -q origin; git -C {INS} fetch -q origin")
# features
src = "state/c47-ledger:coord47/ws/req_working.md"
txt = sh(f"git -C {OPS} show origin/{src}")
if "| REQ-" not in txt:
    lane = "lane/c47_integ31"; src = f"inspire {lane}:app/docs/requirements/ledger.md"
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
bugrows = [r for r in rows if re.match(r"\| C47-(BUG|REDO|CI|INT|OPS|WALK|CUJ-[ABC]-(F\d+|BUG|A\d+))", r[0])]
bpend = sum(r[4] in ("BUILT-NOT-MERGED",) or (r[4] == "IN PROGRESS" and r[2] not in ("-", "")) for r in bugrows)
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
# escalations: only OPEN asks, from the "# OPEN:" line the coordinator keeps at the top of amr_asks.sh (one script, one run command)
op = sh(f"grep -m1 '^# OPEN:' {OPS}/coord47/scripts/amr_asks.sh").strip()[len("# OPEN:"):].strip() or "none"
fpend = states["DEV"] + states.get("LOCAL", 0)
# Amr's global rule (12-08 17:40Z): the heartbeat STARTS with these five lines
print(f"1. **Features: done {fdone} / total {inscope}** (+{fpend} built, waiting to merge to main; {states['BUILDING']} building, {states['OPEN']} open)")
print(f"2. **Bugs: done {bdone} / total {len(bugrows)}** (+{bpend} built, waiting to merge); latest integration CI {ci}")
print(f"3. **Live agents: {a.sessions} sessions, {a.nbuilders} builders** ({a.builders})")
print(f"4. **ETA full done: {a.eta_full}** ({a.eta_moved}); integration green + deployed {a.eta_green}")
print(f"5. **Escalations:** " + ("none" if op == "none" else f"`! bash ~/workspace/inspire-ops/coord47/scripts/amr_asks.sh` -> {op}"))
print()
print(f"| | Item | Status |\n|---|---|---|")
print(f"| | Features by state | " + ", ".join(f"{k} {v}" for k, v in states.most_common()) + f" (source {src}) |")
print(f"| | Work ledger | " + " · ".join(f"{v} {k}" for k, v in wstat.most_common()) + " |")
print(f"| | Cost | {a.cost} |")
