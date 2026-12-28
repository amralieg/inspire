"""REQ-800 generated-App lifecycle walk: plan, pure leftover scan, and a walk over one injected client.

The client (live Databricks calls, supplied by the coordinator) needs two methods:
  do(step, app, job_ids) -> dict   run one lifecycle step, return {"ok": bool, ...}
  list_objects(app, job_ids) -> dict   {"apps","jobs","pipelines","warehouses","runs"} as lists of dicts
"""

STEPS = ("install", "run", "goal_checks", "vibe_add_feature", "recheck", "uninstall")
_ACTIVE = {"PENDING", "QUEUED", "RUNNING", "TERMINATING", "BLOCKED", "WAITING_FOR_RETRY"}


def plan(app, job_ids):
    out = [{"step": s, "app": app, "job_ids": list(job_ids)} for s in STEPS]
    out.append({"step": "leftover_scan", "app": app, "job_ids": list(job_ids)})
    return out


def scan_leftovers(app, job_ids, listed):
    """Pure: objects that survive uninstall. Jobs by id, runs active on those jobs, rest by name containing the App name."""
    ids = set(job_ids)
    left = []
    for a in listed.get("apps", []):
        if a.get("name") == app:
            left.append({"kind": "app", "id": app})
    for j in listed.get("jobs", []):
        if j.get("job_id") in ids:
            left.append({"kind": "job", "id": j["job_id"]})
    for r in listed.get("runs", []):
        if r.get("job_id") in ids and str(r.get("state", "")).upper() in _ACTIVE:
            left.append({"kind": "run", "id": r.get("run_id")})
    for kind, key, idk in (("pipeline", "pipelines", "pipeline_id"), ("warehouse", "warehouses", "id")):
        for o in listed.get(key, []):
            if app in str(o.get("name", "")):
                left.append({"kind": kind, "id": o.get(idk)})
    return left


def walk(app, job_ids, client):
    results = {}
    for s in STEPS:
        results[s] = client.do(s, app, list(job_ids))
    leftovers = scan_leftovers(app, job_ids, client.list_objects(app, list(job_ids)))
    ok = all(r.get("ok") for r in results.values()) and not leftovers
    return {"steps": results, "leftovers": leftovers, "passed": ok}
