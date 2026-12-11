#!/usr/bin/env python3
"""REQ-800 live lifecycle on my-uae: install a SHA on a SCRATCH App, run one small job, uninstall, assert nothing is left.
usage: lifecycle_test.py install [sha] | run | uninstall | assert [--inject] | all [sha]
Reuses upgrade_test.upgrade (G3 install phase -> install_sha.py) and submit_walk.py; HARNESS=dir holding them. State of the
install is the scratch App/schema only. --inject creates one tagged job first and expects the assert job to go RED."""
import importlib.util, json, os, subprocess, sys, time
HERE = os.path.dirname(os.path.abspath(__file__))
HARNESS = os.environ.get("HARNESS", os.path.expanduser("~/c53/wt/b356h/coord47/walk"))
APP, CATALOG, SCHEMA = "inspire-b356-lc", "inspire_kinds_rc7", "inspire_kinds_rc7._inspire_b356_lc"
SHA, WH = "c797925bf", "0ece1cdc84e98661"
PROD = ("inspire-rc2g-uae",)


def guard(app):
    if not app.startswith("inspire-b356-") or app in PROD:
        sys.exit(f"REFUSED: {app} is not a scratch name (inspire-b356-*)")


def db(*a, parse=True):
    o = subprocess.check_output(["databricks", *a, "-p", "my-uae"], text=True)
    return json.loads(o) if parse and o.strip() else o


def upg():
    s = importlib.util.spec_from_file_location("upgrade_test", os.path.join(HARNESS, "upgrade_test.py"))
    m = importlib.util.module_from_spec(s); sys.argv = ["x", "none"]; s.loader.exec_module(m)
    m.APP, m.SCHEMA, m.HERE = APP, SCHEMA, HARNESS
    return m


def tagged_jobs(app):
    return [j["job_id"] for j in db("jobs", "list", "-o", "json") if (j["settings"].get("tags") or {}).get("dbx_inspire_ai_test") == app]


def install(sha=SHA):
    guard(APP)
    if not any(a["name"] == APP for a in db("apps", "list", "-o", "json")):
        db("apps", "create", APP, parse=False)  # install_sha refuses a missing App; this is the only addition to G3
    # G3 install phase = upgrade_test.upgrade -> install_sha.py; same args, plus --assets-tar build (the default tar predates this SHA's app_shell pin)
    subprocess.check_call([sys.executable, os.path.join(HARNESS, "install_sha.py"), sha, "--app", APP, "--schema", SCHEMA, "--may-read", CATALOG, "--assets-tar", "build"])


def run():
    url = db("apps", "get", APP, "-o", "json")["url"]
    o = subprocess.check_output([sys.executable, os.path.join(HARNESS, "submit_walk.py"), "upg_recon.mjs", "--app", url, "--label", "lc_run"], text=True)
    print(o[-1500:])


def uninstall():
    guard(APP)
    for j in tagged_jobs(APP):
        db("jobs", "delete", str(j), parse=False); print("deleted job", j)
    db("apps", "delete", APP, parse=False); print("deleted app", APP)
    db("api", "post", "/api/2.0/sql/statements", "--json", json.dumps({"warehouse_id": WH, "wait_timeout": "30s", "statement": f"DROP SCHEMA IF EXISTS {SCHEMA} CASCADE"}), parse=False)


def assert_clean(inject=False):
    inj = None
    if inject:  # fail-first: one leftover job tagged to the scratch App
        inj = db("jobs", "create", "--json", json.dumps({"name": "lc-injected-leftover", "tags": {"dbx_inspire_ai_test": APP}}))["job_id"]
        print("injected job", inj)
    folder = f"/Workspace/Users/amr.ali@databricks.com/inspire_c47/lifecycle/a_{time.strftime('%Y%m%dT%H%M%SZ', time.gmtime())}"
    db("workspace", "mkdirs", folder, parse=False)
    db("workspace", "import", f"{folder}/lifecycle_assert_job.py", "--file", os.path.join(HERE, "lifecycle_assert_job.py"), "--format", "RAW", "--overwrite", parse=False)
    body = {"run_name": f"inspire b356 lifecycle assert {APP}", "email_notifications": {}, "webhook_notifications": {}, "timeout_seconds": 900,
            "tasks": [{"task_key": "assert", "environment_key": "e", "spark_python_task": {"python_file": f"{folder}/lifecycle_assert_job.py", "parameters": [APP, SCHEMA]}}],
            "environments": [{"environment_key": "e", "spec": {"client": "4"}}]}
    rid = db("jobs", "submit", "--no-wait", "--json", json.dumps(body))["run_id"]
    while True:
        r = db("jobs", "get-run", str(rid), "-o", "json")
        if r["state"].get("life_cycle_state") in ("TERMINATED", "SKIPPED", "INTERNAL_ERROR"): break
        time.sleep(15)
    res = r["state"].get("result_state")
    print(json.dumps({"assert_run_id": rid, "result": res, "message": r["state"].get("state_message", "")[:300]}))
    if inj:
        db("jobs", "delete", str(inj), parse=False); print("removed injected job", inj)
    sys.exit(0 if res == "SUCCESS" else 1)


if __name__ == "__main__":
    c, *a = sys.argv[1:]
    if c == "all":
        install(*a); run(); uninstall(); assert_clean()
    elif c == "assert":
        assert_clean("--inject" in a)
    else:
        {"install": install, "run": run, "uninstall": uninstall}[c](*a)
