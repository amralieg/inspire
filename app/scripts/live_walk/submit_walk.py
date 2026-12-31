# Submit one walk as a serverless job (environment version 4) and print the run id.
# Usage: submit_walk.py --profile P --app APP_URL --base WORKSPACE_FOLDER [--grant-app-sp APP_SP_CLIENT_ID] [--app-name APP] [--classic-node-type NT] SCRIPT NAME [script args...]
# --classic-node-type (REQ-761-c27): run on an ephemeral job cluster instead of serverless, autoscaled up to CLASSIC_MAX_WORKERS (the cap).
import argparse, json, os, re, secrets, shutil, subprocess, tempfile, time, urllib.parse

CLASSIC_MAX_WORKERS = 8  # the stated cap: one job cluster per submit, never more than this many workers; a job cluster ends with its run.
MAX_LIVE_WALKS = 6


def live_walks(listed):
    runs = listed.get("runs", []) if isinstance(listed, dict) else (listed or [])
    return sum(1 for r in runs if str(r.get("run_name", "")).startswith("live walk"))


def walk_folder(base, name, now=None, nonce=None):
    return f"{base}/{name}_{time.strftime('%Y%m%dT%H%M%SZ', time.gmtime(now))}_{nonce or secrets.token_hex(3)}"


def over_cap(profile_listings, cap=MAX_LIVE_WALKS):
    count = sum(live_walks(x) for x in profile_listings)
    return f"{count} live walks are running, the cap is {cap}: wait for one to end before submitting another" if count >= cap else ""


IMPORT_SPEC = re.compile(r"""(?:from\s+|import\s*\(\s*|require\s*\(\s*|import\s+|new\s+URL\(\s*)['"](\.{1,2}/[^'"]+)['"]""")


def resolve_import(base_dir, spec):
    path = os.path.normpath(os.path.join(base_dir, spec))
    for cand in (path, *(path + e for e in (".js", ".mjs", ".cjs", ".json")), *(os.path.join(path, "index" + e) for e in (".js", ".mjs", ".cjs"))):
        if os.path.isfile(cand):
            return cand
    return None


def outside_imports(here):
    """C134W1 (REQ-199, REQ-067 walks): a walk script that imports a file outside this folder (walkbatch1.mjs imports ../../frontend/src/lib/tabs.js)
    died on the serverless job with ERR_MODULE_NOT_FOUND, because only this folder is uploaded. C186W1: the imported files' own relative imports are followed
    too (inspireImplement.js requires ../../shared/useCaseId.mjs). Returns those files as paths relative to app/."""
    app = os.path.normpath(os.path.join(here, "..", ".."))
    here = os.path.normpath(here)
    inside = lambda p: p == here or p.startswith(here + os.sep)
    found, queue = set(), [os.path.join(here, n) for n in sorted(os.listdir(here)) if n.endswith(".mjs")]
    while queue:
        src = queue.pop()
        if not src.endswith((".js", ".mjs", ".cjs")):
            continue
        for spec in IMPORT_SPEC.findall(open(src, encoding="utf-8").read()):
            target = resolve_import(os.path.dirname(src), spec)
            if target and not inside(target) and target.startswith(app + os.sep) and target not in found:
                found.add(target)
                queue.append(target)
    return sorted(os.path.relpath(t, app) for t in found)


def job_spec(name, ws, app, script, extra, classic=None, scripts=None):
    scripts = scripts or ws + "/_scripts"
    # REQ-435: --app is the App URL; an App name reached the walker as WALK_APP and every walk died at once with TypeError Invalid URL.
    if not str(app).startswith(("https://", "http://")):
        raise ValueError(f"--app must be the App URL (https://...), got {app!r}")
    if os.path.basename(str(script)) != str(script):
        raise ValueError(f"script must be a bare file name from this folder (walk_task.sh runs $W/pw/$SCRIPT), got {script!r}")
    # max_retries 0: a red walk must not be run again by the platform (a second run repeats every start the first one made and overwrites walk.log).
    if not str(app).startswith(("https://", "http://")):
        raise ValueError(f"--app must be the full App URL (https://...), got {app!r}: the walker fails with Invalid URL on a bare App name")
    task = {"task_key": "walk", "max_retries": 0, "spark_python_task": {
        "python_file": scripts + "/walk_job.py", "parameters": [scripts, script, ws, app, *extra]}}
    spec = {"run_name": f"live walk {name}", "tasks": [task]}
    if classic:
        task["new_cluster"] = {"spark_version": classic["spark_version"], "node_type_id": classic["node_type_id"],
                               "autoscale": {"min_workers": 1, "max_workers": min(classic.get("max_workers", CLASSIC_MAX_WORKERS), CLASSIC_MAX_WORKERS)}}
    else:
        task["environment_key"] = "e"
        spec["environments"] = [{"environment_key": "e", "spec": {"client": "4"}}]
    return spec


OFF_RUNNER = re.compile(r"Arclet browser|no renderer|PAT bearer", re.I)


def redispatch_name(report):
    m = re.search(r"\b(walk\w*?)([a-y])\b[^\n]*\bBLOCKED\b", report)
    if not m or not OFF_RUNNER.search(report):
        return None
    return m.group(1) + chr(ord(m.group(2)) + 1)


PLATFORM_FAULT = re.compile(r"INTERNAL_ERROR|CLOUD_FAILURE|CLUSTER_ERROR|TEMPORARILY_UNAVAILABLE|REQUEST_LIMIT_EXCEEDED|cluster\b[^\n]{0,40}\b(?:lost|terminated unexpectedly)", re.I)
PLATFORM_STATUS = re.compile(r"\b(?:429|503)\b")
TERMINAL_STATES = ("TERMINATED", "SKIPPED", "INTERNAL_ERROR")


def platform_failure(run):
    st = run.get("state") or {}
    if st.get("result_state") == "SUCCESS":
        return False
    if st.get("life_cycle_state") == "INTERNAL_ERROR":
        return True
    td = (run.get("status") or {}).get("termination_details") or {}
    if td.get("type") == "CLIENT_ERROR":
        return False
    return td.get("type") in ("INTERNAL_ERROR", "CLOUD_FAILURE") or bool(PLATFORM_STATUS.search(str(td.get("code", "")))) or bool(PLATFORM_FAULT.search(f"{td.get('code', '')} {st.get('state_message', '')}"))


def run_walk_bounded(submit, get_run, sleep=time.sleep, poll=30, retries=1):
    run_id = submit()
    while True:
        run = get_run(run_id)
        if (run.get("state") or {}).get("life_cycle_state") in TERMINAL_STATES:
            if retries > 0 and platform_failure(run):
                retries, run_id = retries - 1, submit()
                continue
            return run_id, run
        sleep(poll)


def exit_status(run):
    return 0 if (run.get("state") or {}).get("result_state") == "SUCCESS" else 1


def grant_body(app_sp):
    # The results folder belongs to the submitter; the walk principal cannot read or change its permissions (HTTP 403 at L02, run 754266005338011),
    # so the submitter gives the App service principal CAN MANAGE (the App writes the run's files there with its own token, REQ-620).
    return {"access_control_list": [{"service_principal_name": app_sp, "permission_level": "CAN_MANAGE"}]}


def app_grant_body(walk_sp):
    # REQ-515 (run 644130057920765): the lifecycle walk's uninstall was refused 403 "Only an App manager can uninstall an MVP": the walk principal
    # (secret inspire_walk/client_id) had no CAN MANAGE on the scratch App, so a red walk left its App behind. The submitter grants it before the walk starts.
    return {"access_control_list": [{"service_principal_name": walk_sp, "permission_level": "CAN_MANAGE"}]}


def app_name_of(app, named=None):
    return named or re.sub(r"-\d+$", "", urllib.parse.urlsplit(app if "//" in app else "//" + app).hostname.split(".")[0])


def walk_extra(extra, app_sp):
    # REQ-515: the lifecycle walk makes its own output folder and needs --app-sp to give the App CAN MANAGE there (run 112857149589844 died at L02 without it);
    # the submitter already holds the id for --grant-app-sp, so it hands the same id to the walk unless the caller passed one.
    return list(extra) + (["--app-sp", app_sp] if app_sp and "--app-sp" not in extra else [])


def upload_scripts(profile, dest):
    here = os.path.dirname(os.path.abspath(__file__))
    subprocess.run(["databricks", "workspace", "import-dir", here, dest, "--overwrite", "--profile", profile], check=True, stdout=subprocess.DEVNULL)
    with tempfile.TemporaryDirectory() as pol:
        shutil.copy(os.path.join(here, "..", "walk_policy.py"), pol)
        subprocess.run(["databricks", "workspace", "import-dir", pol, dest, "--overwrite", "--profile", profile], check=True, stdout=subprocess.DEVNULL)
    shared = outside_imports(here)
    if shared:  # laid out under _shared/ as they sit under app/; walk_task.sh copies them next to the job's walk folder, where the import resolves
        with tempfile.TemporaryDirectory() as tmp:
            for rel in shared:
                os.makedirs(os.path.join(tmp, os.path.dirname(rel)), exist_ok=True)
                shutil.copy(os.path.join(here, "..", "..", rel), os.path.join(tmp, rel))
            subprocess.run(["databricks", "workspace", "import-dir", tmp, dest + "/_shared", "--overwrite", "--profile", profile], check=True, stdout=subprocess.DEVNULL)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--profile", required=True)
    ap.add_argument("--app", required=True)
    ap.add_argument("--base", required=True, help="workspace folder that receives scripts and results")
    ap.add_argument("--classic-node-type", help="run on an ephemeral job cluster of this node type instead of serverless")
    ap.add_argument("--classic-spark-version", default="15.4.x-scala2.12")
    ap.add_argument("--grant-app-sp", help="App service principal client id that gets CAN MANAGE on the results folder before the walk starts")
    ap.add_argument("--app-name", help="App name: the walk principal gets CAN MANAGE on it so the walk can uninstall what it built")
    ap.add_argument("--also-profile", action="append", default=[], help="another profile whose running walks count toward the cap")
    ap.add_argument("--upload-only", action="store_true", help="upload the walk scripts once to <base>/_scripts_<stamp>, print SCRIPTS <path> and stop")
    ap.add_argument("--scripts-dir", help="workspace folder of an earlier --upload-only: skips the per-walk upload, which took 30-90 s")
    ap.add_argument("--max-live-walks", type=int, default=MAX_LIVE_WALKS)
    ap.add_argument("--wait", action="store_true", help="wait for the run and submit it once more when the Databricks platform (not the walk) failed it")
    ap.add_argument("--redispatch-from", help="walk report of a walk BLOCKED off the serverless runner; submits its next letter on serverless")
    ap.add_argument("script")
    ap.add_argument("name", nargs="?")
    ap.add_argument("extra", nargs="*", default=[])
    a, rest = ap.parse_known_args(); a.extra += rest
    if a.redispatch_from:
        a.name = redispatch_name(open(a.redispatch_from, encoding="utf-8").read())
        if not a.name:
            raise SystemExit("the report names no walk BLOCKED off the serverless walk runner")
        a.classic_node_type = None
    listings = [json.loads(subprocess.run(["databricks", "jobs", "list-runs", "--active-only", "-o", "json", "--profile", p], check=True, capture_output=True, text=True).stdout or "[]")
                for p in [a.profile, *a.also_profile]]
    refused = over_cap(listings, a.max_live_walks)
    if refused:
        raise SystemExit(refused)
    if a.upload_only:
        dest = walk_folder(a.base, "_scripts")
        upload_scripts(a.profile, dest)
        print("SCRIPTS", dest)
        raise SystemExit(0)
    ws = walk_folder(a.base, a.name)
    if not a.scripts_dir:
        upload_scripts(a.profile, ws + "/_scripts")
    if a.grant_app_sp:
        st = json.loads(subprocess.run(["databricks", "workspace", "get-status", ws, "--profile", a.profile, "-o", "json"], check=True, capture_output=True, text=True).stdout)
        subprocess.run(["databricks", "permissions", "update", "directories", str(st["object_id"]), "--json", json.dumps(grant_body(a.grant_app_sp)), "--profile", a.profile],
                       check=True, stdout=subprocess.DEVNULL)
    a.app_name = None if "--walk-scope" in a.extra else app_name_of(a.app, a.app_name)
    if a.app_name:
        import base64
        sec = json.loads(subprocess.run(["databricks", "secrets", "get-secret", "inspire_walk", "client_id", "--profile", a.profile, "-o", "json"], check=True, capture_output=True, text=True).stdout)
        walk_sp = base64.b64decode(sec["value"]).decode()
        subprocess.run(["databricks", "apps", "update-permissions", a.app_name, "--json", json.dumps(app_grant_body(walk_sp)), "--profile", a.profile],
                       check=True, stdout=subprocess.DEVNULL)
    classic = {"node_type_id": a.classic_node_type, "spark_version": a.classic_spark_version} if a.classic_node_type else None
    spec = job_spec(a.name, ws, a.app, a.script, walk_extra(a.extra, a.grant_app_sp), classic, a.scripts_dir)
    f = tempfile.NamedTemporaryFile("w", suffix=".json", delete=False); json.dump(spec, f); f.close()
    def submit():
        out = subprocess.run(["databricks", "jobs", "submit", "--no-wait", "--json", "@" + f.name, "--profile", a.profile, "-o", "json"],
                             capture_output=True, text=True)
        print(out.stdout, out.stderr, "RESULTS", ws)
        return json.loads(out.stdout or "{}").get("run_id")

    def get_run(run_id):
        return json.loads(subprocess.run(["databricks", "jobs", "get-run", str(run_id), "--profile", a.profile, "-o", "json"], check=True, capture_output=True, text=True).stdout)

    if a.wait:
        run_id, run = run_walk_bounded(submit, get_run)
        print("RUN", run_id, run.get("state"))
        raise SystemExit(exit_status(run))
    else:
        submit()
