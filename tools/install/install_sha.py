#!/usr/bin/env python3
"""Install one Inspire SHA on a workspace through the workspace installer, on serverless (CLAUDE.md section 5).

usage: install_sha.py <sha or origin/ref> --app <scratch-app> --assets-tar <workspace path|build> [--tag T]
                      [--warehouse ID] [--catalog C] [--no-wait]   (env: DATABRICKS_PROFILE, INSPIRE_REPO)

Steps
 1. Refuse to start while any job run of the App's service principal is active (the install restarts the App).
 2. Make a fresh install folder, import the offline socket guard, the settings file (local_files 1) and the build scripts.
 3. Submit ONE serverless run: task build (clone SHA, package-for-workspace.sh, release.py build + verify, copy the four
    files into the folder, import the stamped installer notebook), then task install (guard offline -> inspire_installer).
 4. Wait for the App to serve the new deployment, then prove: /api/defaults envSkipsSetupWizard is true, its
    frontendBuild.jsBundle equals the build's bundle, and the served index.html loads that same bundle.
The walk SP token (secret scope inspire_walk) is only held in memory. No notifications: email_notifications {} and no webhooks.
"""
import argparse, base64, json, os, re, subprocess, sys, time, urllib.parse, urllib.request

# Configuration comes from the environment (no workspace, user or path is committed).
P = os.environ.get("DATABRICKS_PROFILE", "DEFAULT")
REPO = os.path.expanduser(os.environ.get("INSPIRE_REPO", ""))   # the inspire clone; required, no default
HERE = os.path.dirname(os.path.abspath(__file__))
INSTALLS = os.environ.get("INSTALLS_JSONL") or os.path.join(HERE, "installs.jsonl")   # one records file: walk_suite.py reads the same path


def _host():
    return json.loads(subprocess.check_output(["databricks", "auth", "describe", "-p", P, "-o", "json"], text=True))["details"]["host"].rstrip("/")


def _me():
    return json.loads(subprocess.check_output(["databricks", "current-user", "me", "-p", P, "-o", "json"], text=True))["userName"]


def db(*args, parse=True):
    out = subprocess.check_output(["databricks", *args, "-p", P], text=True)
    return json.loads(out) if parse and out.strip() else out


def log(msg):
    print(time.strftime("%H:%M:%SZ ", time.gmtime()) + msg, flush=True)


def active_sp_runs(sp_app_id):
    found, token = [], ""
    while True:
        q = "/api/2.1/jobs/runs/list?active_only=true&limit=25" + (f"&page_token={token}" if token else "")
        page = db("api", "get", q)
        for r in page.get("runs", []):
            if sp_app_id in (r.get("creator_user_name"), r.get("run_as_user_name")):
                found.append((r["run_id"], r.get("run_name")))
        token = page.get("next_page_token")
        if not token:
            return found


def walk_token():
    def sec(k):
        return base64.b64decode(db("secrets", "get-secret", "inspire_walk", k, "-o", "json")["value"]).decode().strip()
    cid, cs = sec("client_id"), sec("client_secret")
    req = urllib.request.Request(_host() + "/oidc/v1/token", data=urllib.parse.urlencode(
        {"grant_type": "client_credentials", "scope": "all-apis"}).encode(),
        headers={"Authorization": "Basic " + base64.b64encode(f"{cid}:{cs}".encode()).decode()})
    return json.load(urllib.request.urlopen(req, timeout=30))["access_token"]


def get(url, tok, raw=False):
    r = urllib.request.urlopen(urllib.request.Request(url, headers={"Authorization": "Bearer " + tok}), timeout=60)
    body = r.read().decode(errors="replace")
    return body if raw else json.loads(body)


def backend_tied(dep, defaults, build, folder):
    """Proof that the running backend is this build: the deployment's source lies under the install folder, or agentVersion equals the build's version."""
    src = (dep.get("source_code_path") or "").removeprefix("/Workspace")
    return bool(src) and src.startswith(folder.removeprefix("/Workspace") + "/") or (bool(build.get("version")) and defaults.get("agentVersion") == build["version"])


def served_state(url, tok):
    """/api/defaults plus the index-*.js bundles the served index.html loads (shared by the install proof and walk_suite.py)."""
    d = get(url + "/api/defaults", tok)
    html = get(url + "/", tok, raw=True)
    return d, sorted(set(re.findall(r"/assets/(index-[\w-]+\.js)", html)))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("ref")
    ap.add_argument("--app", required=True, help="scratch app only")
    ap.add_argument("--tag", default="v0.0.0-install")
    ap.add_argument("--assets-tar", required=True, help="workspace path of inspire-assets.tar, or 'build'")
    ap.add_argument("--warehouse", default=os.environ.get("INSPIRE_WAREHOUSE", ""))
    ap.add_argument("--catalog", default=os.environ.get("INSPIRE_CATALOG", ""))
    ap.add_argument("--schema", default="")
    ap.add_argument("--may-read", default="")
    ap.add_argument("--no-wait", action="store_true")
    a = ap.parse_args()
    if not REPO or not os.path.isdir(os.path.join(REPO, ".git")):
        sys.exit(f"REFUSED: INSPIRE_REPO '{REPO}' is not a git clone (set INSPIRE_REPO)")
    if not re.fullmatch(r"[0-9a-f]{40}", a.ref) and subprocess.run(["git", "-C", REPO, "fetch", "-q", "origin"]).returncode:
        sys.exit(f"REFUSED: git fetch failed in {REPO}; '{a.ref}' could resolve to a stale commit (pass a full 40-hex SHA or fix the fetch)")
    BASE = f"/Workspace/Users/{_me()}/inspire_install"
    sha = subprocess.check_output(["git", "-C", REPO, "rev-parse", a.ref + "^{commit}"], text=True).strip()
    app = db("apps", "get", a.app, "-o", "json")
    sp = app["service_principal_client_id"]
    before = (app.get("active_deployment") or {}).get("deployment_id")
    busy = active_sp_runs(sp)
    if busy:
        sys.exit(f"REFUSED: the App's service principal {sp} has active runs {busy}; the install would restart the App under them")
    log(f"sha {sha}; App {a.app} SP {sp} has no active runs; current deployment {before}")

    stamp = time.strftime("%Y%m%dT%H%M%SZ", time.gmtime())
    folder = f"{BASE}/{sha[:10]}_{stamp}"
    scripts = f"{folder}/_scripts"
    db("workspace", "mkdirs", scripts, parse=False)
    for name in ("build_release.sh", "build_release.py"):
        db("workspace", "import", f"{scripts}/{name}", "--file", os.path.join(HERE, name), "--format", "RAW", "--overwrite", parse=False)
    db("workspace", "import", f"{folder}/guard", "--file", os.path.join(HERE, "install_guard.py"), "--format", "SOURCE",
       "--language", "PYTHON", "--overwrite", parse=False)
    # Placeholder so the install task's notebook path exists at submit; the build task overwrites it with the stamped installer.
    ph = os.path.join("/tmp", f"inspire_placeholder_{stamp}.py")
    open(ph, "w").write("# Databricks notebook source\nraise SystemExit('placeholder: the build task did not import the installer')\n")
    db("workspace", "import", f"{folder}/inspire_installer", "--file", ph, "--format", "SOURCE", "--language", "PYTHON", "--overwrite", parse=False)
    os.remove(ph)
    settings = {"app_name": a.app, "warehouse_id": a.warehouse, "catalog": a.catalog, "test_tag": a.app, "local_files": "1", **({"inspire_schema": a.schema} if a.schema else {})}
    sf = os.path.join("/tmp", f"inspire_settings_{stamp}.json")
    json.dump(settings, open(sf, "w"))
    db("workspace", "import", f"{folder}/inspire_installer_test.json", "--file", sf, "--format", "RAW", "--overwrite", parse=False)
    os.remove(sf)

    body = {"run_name": f"inspire install {sha[:10]} -> {a.app}", "email_notifications": {}, "webhook_notifications": {},
            "notification_settings": {"no_alert_for_skipped_runs": True, "no_alert_for_canceled_runs": True},
            "timeout_seconds": 5400,
            "tasks": [
                {"task_key": "build", "environment_key": "b", "timeout_seconds": 3600,
                 "spark_python_task": {"python_file": f"{scripts}/build_release.py",
                                       "parameters": [sha, a.tag, folder, a.assets_tar, scripts]}},
                {"task_key": "install", "depends_on": [{"task_key": "build"}], "environment_key": "i", "timeout_seconds": 1800,
                 "max_retries": 0, "disable_auto_optimization": True,
                 "notebook_task": {"notebook_path": f"{folder}/guard".removeprefix("/Workspace"),
                                   "base_parameters": {"guard_mode": "offline", **({"02_data_catalogs_inspire_may_read": a.may_read} if a.may_read else {})}, "source": "WORKSPACE"}}],
            "environments": [{"environment_key": "b", "spec": {"client": "4"}}, {"environment_key": "i", "spec": {"client": "2"}}]}
    run_id = db("jobs", "submit", "--no-wait", "--json", json.dumps(body))["run_id"]
    rec = {"run_id": run_id, "sha": sha, "app": a.app, "folder": folder, "submitted": stamp}
    with open(INSTALLS, "a") as fh:
        fh.write(json.dumps(rec) + "\n")
    log("SUBMITTED " + json.dumps(rec))
    if a.no_wait:
        return 0

    while True:
        r = db("jobs", "get-run", str(run_id), "-o", "json")
        st = r["state"]
        if st.get("life_cycle_state") in ("TERMINATED", "SKIPPED", "INTERNAL_ERROR"):
            break
        log(f"run {run_id}: " + ", ".join(f"{t['task_key']}={t['state'].get('life_cycle_state')}" for t in r["tasks"]))
        time.sleep(60)
    tasks = {t["task_key"]: t for t in r["tasks"]}
    log(f"run {run_id} {st.get('result_state')}: " + ", ".join(
        f"{k}={t['state'].get('result_state')} ({t.get('execution_duration', 0) // 1000} s, task run {t['run_id']})" for k, t in tasks.items()))
    if st.get("result_state") != "SUCCESS":
        sys.exit(f"INSTALL RED: run {run_id} {st.get('state_message', '')[:300]}; logs: {folder}/build.log and task runs above")
    build = json.loads(db("workspace", "export", f"{folder}/build_result.json", "--format", "AUTO", parse=False))

    tok = walk_token()
    url = app["url"]
    deadline = time.time() + 1200
    while True:
        app = db("apps", "get", a.app, "-o", "json")
        dep = app.get("active_deployment") or {}
        try:
            d, served = served_state(url, tok)
        except Exception:
            d, served = {}, []
        fb = d.get("frontendBuild") or {}
        if dep.get("deployment_id") != before and fb.get("jsBundle") == build["jsBundle"]:
            break
        if time.time() > deadline:
            sys.exit(f"INSTALL NOT SERVED after 20 min: deployment {dep.get('deployment_id')} (was {before}), "
                     f"served {fb.get('jsBundle')}, build {build['jsBundle']}")
        log(f"waiting for the App: deployment {dep.get('deployment_id')}, serving {fb.get('jsBundle')}")
        time.sleep(30)
    proof = {"sha": sha, "app": a.app, "url": url, "bundle": dep.get("source_code_path"), "deployment_id": dep.get("deployment_id"),
             "app_state": (app.get("app_status") or {}).get("state"), "agentVersion": d.get("agentVersion"),
             "envSkipsSetupWizard": d.get("envSkipsSetupWizard"), "build_jsBundle": build["jsBundle"],
             "defaults_jsBundle": fb.get("jsBundle"), "served_index_js": served, "builtAt": fb.get("builtAt"),
             "run_id": run_id, "folder": folder, "manifest_sha256": build["files"]}
    proof["backend_tied"] = backend_tied(dep, d, build, folder)
    ok = proof["backend_tied"] and proof["envSkipsSetupWizard"] is True and served == [build["jsBundle"]] and fb.get("jsBundle") == build["jsBundle"]
    proof["result"] = "GREEN" if ok else "RED"
    with open(INSTALLS, "a") as fh:
        fh.write(json.dumps(proof) + "\n")
    log("PROOF " + json.dumps(proof, indent=1))
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
