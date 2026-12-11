#!/usr/bin/env python3
"""collect_ci.py <run_id> : per-task state + failing lines from the result JSONs."""
import json, subprocess, sys, os
from collections import Counter
P = "my-uae"; here = os.path.dirname(os.path.abspath(__file__))

def locate(run_id, r, ledger):
    """runs.jsonl record, else sha/results from the run's own task parameters (runs submitted elsewhere)."""
    rec = next((json.loads(l) for l in open(ledger) if json.loads(l)["run_id"] == int(run_id)), None)
    if rec: return rec
    p = r["tasks"][0]["spark_python_task"]["parameters"]
    return {"sha": p[0], "label": "(not in runs.jsonl)", "results": p[4]}

def main(run_id):
    r = json.loads(subprocess.check_output(["databricks", "jobs", "get-run", run_id, "-p", P, "-o", "json"], text=True))
    rec = locate(run_id, r, os.path.join(here, "runs.jsonl"))
    print("run", run_id, rec["sha"][:10], rec["label"], r["state"].get("life_cycle_state"), r["state"].get("result_state", ""))
    states = {}
    for t in r.get("tasks", []):
        s = t["state"]; states[t["task_key"]] = s.get("result_state") or s.get("life_cycle_state")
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

if __name__ == "__main__": main(sys.argv[1])
