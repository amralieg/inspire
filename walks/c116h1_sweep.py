#!/usr/bin/env python3
"""c116h1 1 h failure-class sweep (read-only). For each profile: list job runs started in the last hour, keep FAILED, read each failed run's task
outputs/state messages, and count REQ-1481 (InspireOutcomeMissing + VALUE_AT_STAKE_FORMULA) and REQ-1482 ('group_by is ... requires all')."""
import json, subprocess, sys, time, re
from concurrent.futures import ThreadPoolExecutor
PROFILES = ["my-uae", "my-aws", "my-gcp", "my-adp"]
WIN_MS = 3600 * 1000
def cli(p, *a):
    r = subprocess.run(["databricks", *a, "--profile", p, "-o", "json"], capture_output=True, text=True, timeout=120)
    try: return json.loads(r.stdout) if r.stdout.strip() else None
    except Exception: return None
def text_of(p, rid):
    run = cli(p, "jobs", "get-run", str(rid)) or {}
    blob = [json.dumps(run.get("state", {}))]
    for t in run.get("tasks", []) or []:
        blob.append(json.dumps(t.get("state", {})))
        out = cli(p, "jobs", "get-run-output", str(t.get("run_id")))
        if out: blob.append(json.dumps({k: out.get(k) for k in ("error", "error_trace", "notebook_output", "logs")}))
    return run, "\n".join(blob)
def sweep(p):
    since = int(time.time() * 1000) - WIN_MS
    # The CLI returns a JSON list and pages by itself up to --limit.
    runs = cli(p, "jobs", "list-runs", "--start-time-from", str(since), "--limit", "2000", "--expand-tasks=false") or []
    if isinstance(runs, dict): runs = runs.get("runs", [])
    failed = [r for r in runs if (r.get("state") or {}).get("result_state") in ("FAILED", "TIMEDOUT", "INTERNAL_ERROR")]
    res = {"profile": p, "window_ms": WIN_MS, "scanned": len(runs), "failed": len(failed), "req1481": [], "req1482": [], "unreadable": 0}
    def one(r):
        try: run, t = text_of(p, r["run_id"])
        except Exception: return r["run_id"], None, None
        return r["run_id"], run, t
    with ThreadPoolExecutor(8) as ex:
        for rid, run, t in ex.map(one, failed):
            if t is None: res["unreadable"] += 1; continue
            if "InspireOutcomeMissing" in t and "VALUE_AT_STAKE_FORMULA" in t: res["req1481"].append([rid, run.get("start_time")])
            if re.search(r"group_by is .*requires all", t): res["req1482"].append([rid, run.get("start_time")])
    return res
out = [sweep(p) for p in PROFILES]
print(json.dumps(out, indent=1))
