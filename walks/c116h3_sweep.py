#!/usr/bin/env python3
"""Failure-class sweep (REQ-1478, REQ-1470): FAILED job runs of the last 3h per profile.
Usage: c116h3_sweep.py OUT.json  (reads only; never starts or cancels a run)"""
import json, subprocess, sys, time, concurrent.futures as cf
PROFILES = ["my-uae", "my-aws", "my-gcp", "my-adp"]
NOW = int(time.time() * 1000); FROM = NOW - 3 * 3600 * 1000
P1478, P1470 = "Business Name is required", "InspireOutcomeMissing"

def api(profile, path, **q):
    args = ["databricks", "api", "get", path, "--profile", profile] + (["--json", json.dumps(q)] if q else [])
    r = subprocess.run(args, capture_output=True, text=True, timeout=120)
    if r.returncode: raise RuntimeError(r.stderr.strip()[:300])
    return json.loads(r.stdout or "{}")

def list_runs(profile):
    runs, token = [], None
    while True:
        q = dict(start_time_from=FROM, completed_only=True, limit=25)
        if token: q["page_token"] = token
        d = api(profile, "/api/2.1/jobs/runs/list", **q)
        runs += d.get("runs", [])
        token = d.get("next_page_token")
        if not token or len(runs) > 20000: return runs

def failed_text(profile, run):
    """state message plus every task's error text"""
    texts = [run["state"].get("state_message", "")]
    try:
        d = api(profile, "/api/2.1/jobs/runs/get", run_id=run["run_id"])
        for t in d.get("tasks", []):
            if t.get("state", {}).get("result_state") == "FAILED":
                texts.append(t["state"].get("state_message", ""))
                try:
                    o = api(profile, "/api/2.1/jobs/runs/get-output", run_id=t["run_id"])
                    texts += [o.get("error", ""), o.get("error_trace", "")]
                except Exception as e: texts.append("")
    except Exception as e: texts.append("")
    return "\n".join(x or "" for x in texts)

def sweep(profile):
    out = dict(profile=profile, window_h=3, from_ms=FROM, to_ms=NOW)
    try: runs = list_runs(profile)
    except Exception as e: out["error"] = str(e); return out
    failed = [r for r in runs if r.get("state", {}).get("result_state") == "FAILED"]
    out.update(scanned=len(runs), failed=len(failed), m1478=[], m1470=[], preview_by_job={})
    with cf.ThreadPoolExecutor(8) as ex:
        texts = list(ex.map(lambda r: failed_text(profile, r), failed))
    for r, t in zip(failed, texts):
        rid = r["run_id"]
        if P1478 in t: out["m1478"].append(rid)
        if P1470 in t and "inspire_merge_run" in t: out["m1470"].append(rid)
    # repeated preview-validation launches: runs of one job whose parameters/name mark a preview, 3+ in the window
    by_job = {}
    for r in runs:
        blob = json.dumps([r.get("run_name"), r.get("overriding_parameters"), r.get("job_parameters")]).lower()
        if "preview" in blob: by_job.setdefault(r["job_id"], []).append(r["run_id"])
    out["preview_by_job"] = {str(j): v for j, v in by_job.items() if len(v) >= 3}
    return out

if __name__ == "__main__":
    with cf.ThreadPoolExecutor(4) as ex: res = list(ex.map(sweep, PROFILES))
    json.dump(res, open(sys.argv[1], "w"), indent=1)
    for r in res: print({k: (v if not isinstance(v, list) else (len(v), max(v) if v else None)) for k, v in r.items()})
