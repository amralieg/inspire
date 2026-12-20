"""REQ-1534 part 2: a walk drives the App, and the App's build jobs create dashboards, Genie spaces, alerts and jobs.
Each build job names the assets it made in its tags (dbx_inspire_ai_dashboard_id, _genie_space_id, _alert_ids), so after the walk
every implement job created since the walk started gives the exact ids to delete. Only jobs created inside the walk's own
window count, so another session's assets are never selected. Apps are never deleted here (an App is created and removed by its installer)."""
from owned_cleanup import RunScope

TAG = "dbx_inspire_ai_"
RUN_TYPE_TAG = TAG + "run_type"


def tag_ids(value):
    return [i for i in str(value or "").replace(";", ",").split(",") if i.strip()]


def created_assets(jobs, since_ms):
    """[(kind, id)] for every implement job created at or after since_ms: its dashboard, Genie space and alerts, then the job itself."""
    found = []
    for job in jobs:
        settings = job.get("settings") or {}
        tags = settings.get("tags") or {}
        if int(job.get("created_time") or 0) < since_ms or tags.get(RUN_TYPE_TAG) != "implement":
            continue
        for kind, key in (("dashboard", "dashboard_id"), ("genie", "genie_space_id"), ("alert", "alert_ids")):
            found += [(kind, i.strip()) for i in tag_ids(tags.get(TAG + key))]
        found.append(("job", str(job["job_id"])))
    return list(dict.fromkeys(found))


def sdk_deleters(w):
    """kind -> a delete through the databricks-sdk WorkspaceClient `w`."""
    return {"dashboard": lambda i: w.lakeview.trash(i), "genie": lambda i: w.genie.trash_space(i),
            "alert": lambda i: w.alerts.delete(i), "job": lambda i: w.jobs.delete(int(i))}


def track_created(scope, jobs, since_ms):
    for kind, ident in created_assets(jobs, since_ms):
        scope.track(kind, ident)


def new_walk_scope(w, run_id=None, ledger=None, log=print):
    return RunScope(sdk_deleters(w), run_id=run_id, ledger=ledger, log=log)


def list_jobs_as_dicts(w):
    return [j.as_dict() for j in w.jobs.list()]
