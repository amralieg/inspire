#!/usr/bin/env python3
"""collect_ci.py <run_id> : per-task state + failing lines from the result JSONs."""
import json, subprocess, sys, os
P = "my-uae"; run_id = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
rec = next(json.loads(l) for l in open(os.path.join(here, "runs.jsonl")) if json.loads(l)["run_id"] == int(run_id))
r = json.loads(subprocess.check_output(["databricks", "jobs", "get-run", run_id, "-p", P, "-o", "json"], text=True))
print("run", run_id, rec["sha"][:10], rec["label"], r["state"].get("life_cycle_state"), r["state"].get("result_state", ""))
states = {}
for t in r.get("tasks", []):
    s = t["state"]; states[t["task_key"]] = s.get("result_state") or s.get("life_cycle_state")
from collections import Counter
print(Counter(states.values()))
for k, v in sorted(states.items()):
    if v not in ("SUCCESS",):
        js = None
        try:
            js = json.loads(subprocess.check_output(["databricks", "workspace", "export", f"{rec['results']}/{k}.json", "--format", "AUTO", "-p", P], text=True, stderr=subprocess.DEVNULL))
        except Exception: pass
        print(f"--- {k}: {v}" + (f" rc={js['rc']} {js['seconds']}s" if js else ""))
        if js:
            for l in js["fails"][:60]: print("   ", l[:220])
