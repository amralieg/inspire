# Submit one walk as a serverless job (environment version 4) and print the run id.
# Usage: submit_walk.py --profile P --app APP_URL --base WORKSPACE_FOLDER [--grant-app-sp APP_SP_CLIENT_ID] [--classic-node-type NT] SCRIPT NAME [script args...]
# --classic-node-type (REQ-761-c27): run on an ephemeral job cluster instead of serverless, autoscaled up to CLASSIC_MAX_WORKERS (the cap).
import argparse, json, os, subprocess, tempfile, time
from owned_cleanup import RunScope

CLASSIC_MAX_WORKERS = 8  # the stated cap: one job cluster per submit, never more than this many workers; a job cluster ends with its run.


def job_spec(name, ws, app, script, extra, classic=None, run_id=None):
    # REQ-435: --app is the App URL; an App name reached the walker as WALK_APP and every walk died at once with TypeError Invalid URL.
    if not str(app).startswith(("https://", "http://")):
        raise ValueError(f"--app must be the App URL (https://...), got {app!r}")
    if os.path.basename(str(script)) != str(script):
        raise ValueError(f"script must be a bare file name from this folder (walk_task.sh runs $W/pw/$SCRIPT), got {script!r}")
    # max_retries 0: a red walk must not be run again by the platform (a second run repeats every start the first one made and overwrites walk.log).
    if not str(app).startswith(("https://", "http://")):
        raise ValueError(f"--app must be the full App URL (https://...), got {app!r}: the walker fails with Invalid URL on a bare App name")
    task = {"task_key": "walk", "max_retries": 0, "spark_python_task": {
        "python_file": ws + "/_scripts/walk_job.py", "parameters": [ws + "/_scripts", script, ws, app, *extra]}}
    spec = {"run_name": f"live walk {name}" + (f" {run_id}" if run_id else ""), "tasks": [task]}  # REQ-1534: stamped with the submit's run id
    if classic:
        task["new_cluster"] = {"spark_version": classic["spark_version"], "node_type_id": classic["node_type_id"],
                               "autoscale": {"min_workers": 1, "max_workers": min(classic.get("max_workers", CLASSIC_MAX_WORKERS), CLASSIC_MAX_WORKERS)}}
    else:
        task["environment_key"] = "e"
        spec["environments"] = [{"environment_key": "e", "spec": {"client": "4"}}]
    return spec


def grant_body(app_sp):
    # The results folder belongs to the submitter; the walk principal cannot read or change its permissions (HTTP 403 at L02, run 754266005338011),
    # so the submitter gives the App service principal CAN MANAGE (the App writes the run's files there with its own token, REQ-620).
    return {"access_control_list": [{"service_principal_name": app_sp, "permission_level": "CAN_MANAGE"}]}


def walk_extra(extra, app_sp):
    # REQ-515: the lifecycle walk makes its own output folder and needs --app-sp to give the App CAN MANAGE there (run 112857149589844 died at L02 without it);
    # the submitter already holds the id for --grant-app-sp, so it hands the same id to the walk unless the caller passed one.
    return list(extra) + (["--app-sp", app_sp] if app_sp and "--app-sp" not in extra else [])


TERMINAL = ("TERMINATED", "SKIPPED", "INTERNAL_ERROR")


def wait_run(scope, run_id, get_state, poll=20, sleep=time.sleep):
    """REQ-1534: tracks the submitted run so a raise or kill while waiting cancels it; a run seen finishing is released.
    get_state(run_id) -> life_cycle_state. Returns the final state."""
    scope.track("walk_run", run_id)
    while True:
        state = get_state(run_id)
        if state in TERMINAL:
            scope.release("walk_run", run_id)
            return state
        sleep(poll)


def cli_run(profile, *args):
    return subprocess.run(["databricks", *args, "--profile", profile], capture_output=True, text=True, check=True).stdout


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--profile", required=True)
    ap.add_argument("--app", required=True)
    ap.add_argument("--base", required=True, help="workspace folder that receives scripts and results")
    ap.add_argument("--classic-node-type", help="run on an ephemeral job cluster of this node type instead of serverless")
    ap.add_argument("--classic-spark-version", default="15.4.x-scala2.12")
    ap.add_argument("--grant-app-sp", help="App service principal client id that gets CAN MANAGE on the results folder before the walk starts")
    ap.add_argument("--wait", action="store_true", help="REQ-1534: stay until the run ends and cancel it if this script raises or is killed")
    ap.add_argument("script")
    ap.add_argument("name")
    ap.add_argument("extra", nargs="*", default=[])
    a, rest = ap.parse_known_args(); a.extra += rest
    ws = f"{a.base}/{a.name}_{time.strftime('%Y%m%dT%H%M%SZ', time.gmtime())}"
    here = os.path.dirname(os.path.abspath(__file__))
    subprocess.run(["databricks", "workspace", "import-dir", here, ws + "/_scripts", "--overwrite", "--profile", a.profile],
                   check=True, stdout=subprocess.DEVNULL)
    if a.grant_app_sp:
        st = json.loads(subprocess.run(["databricks", "workspace", "get-status", ws, "--profile", a.profile, "-o", "json"], check=True, capture_output=True, text=True).stdout)
        subprocess.run(["databricks", "permissions", "update", "directories", str(st["object_id"]), "--json", json.dumps(grant_body(a.grant_app_sp)), "--profile", a.profile],
                       check=True, stdout=subprocess.DEVNULL)
    classic = {"node_type_id": a.classic_node_type, "spark_version": a.classic_spark_version} if a.classic_node_type else None
    scope = RunScope({"walk_run": lambda rid: cli_run(a.profile, "jobs", "cancel-run", str(rid))})
    spec = job_spec(a.name, ws, a.app, a.script, walk_extra(a.extra, a.grant_app_sp), classic, run_id=scope.run_id)
    f = tempfile.NamedTemporaryFile("w", suffix=".json", delete=False); json.dump(spec, f); f.close()
    out = subprocess.run(["databricks", "jobs", "submit", "--no-wait", "--json", "@" + f.name, "--profile", a.profile, "-o", "json"],
                         capture_output=True, text=True)
    print(out.stdout, out.stderr, "RESULTS", ws)
    if a.wait:  # without --wait the run is meant to outlive this script (the coordinator's watcher follows it)
        run_id = json.loads(out.stdout)["run_id"]
        state_of = lambda rid: json.loads(cli_run(a.profile, "jobs", "get-run", str(rid), "-o", "json"))["state"]["life_cycle_state"]
        with scope:
            print("RUN ENDED", wait_run(scope, run_id, state_of))
