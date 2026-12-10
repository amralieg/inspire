#!/usr/bin/env python3
"""Upgrade test v1.6.0 -> a new SHA on my-uae (REQ-UPG-01). Scratch App inspire-c47-upg, schema _inspire_c47_upg.
usage: upgrade_test.py install160     # install the v1.6.0 GitHub release (online installer, as a user would)
Seed / upgrade / verify phases: seed with submit_walk.py upgrade_seed.mjs, upgrade with install_sha.py <sha> --app inspire-c47-upg --schema inspire_kinds_rc7._inspire_c47_upg,
verify with submit_walk.py upgrade_verify.mjs. No notifications on any job.
"""
import json, os, subprocess, sys, time
P = "my-uae"; ME = "amr.ali@databricks.com"
APP = "inspire-c47-upg"; SCHEMA = "inspire_kinds_rc7._inspire_c47_upg"
HERE = os.path.dirname(os.path.abspath(__file__))
def db(*a, parse=True):
    o = subprocess.check_output(["databricks", *a, "-p", P], text=True)
    return json.loads(o) if parse and o.strip() else o
if sys.argv[1] == "install160":
    stamp = time.strftime("%Y%m%dT%H%M%SZ", time.gmtime())
    folder = f"/Workspace/Users/{ME}/inspire_c47/upgrade/v160_{stamp}"
    d = f"/tmp/upg_v160_{stamp}"; os.makedirs(d)
    subprocess.check_call(["gh", "release", "download", "v1.6.0", "-R", "amralieg/inspire", "-p", "inspire_installer.py", "-D", d])
    db("workspace", "mkdirs", folder, parse=False)
    db("workspace", "import", f"{folder}/inspire_installer", "--file", f"{d}/inspire_installer.py", "--format", "SOURCE", "--language", "PYTHON", "--overwrite", parse=False)
    sf = f"{d}/s.json"
    json.dump({"app_name": APP, "warehouse_id": "0ece1cdc84e98661", "catalog": "inspire_kinds_rc7", "test_tag": APP, "inspire_schema": SCHEMA}, open(sf, "w"))
    db("workspace", "import", f"{folder}/inspire_installer_test.json", "--file", sf, "--format", "RAW", "--overwrite", parse=False)
    body = {"run_name": f"inspire c47 install v1.6.0 -> {APP}", "email_notifications": {}, "webhook_notifications": {},
            "notification_settings": {"no_alert_for_skipped_runs": True, "no_alert_for_canceled_runs": True}, "timeout_seconds": 3600,
            "tasks": [{"task_key": "install", "environment_key": "i", "timeout_seconds": 3600, "max_retries": 0,
                       "notebook_task": {"notebook_path": f"{folder}/inspire_installer".removeprefix("/Workspace"), "source": "WORKSPACE", "base_parameters": {"02_data_catalogs_inspire_may_read": "inspire_kinds_rc7"}}}],
            "environments": [{"environment_key": "i", "spec": {"client": "2"}}]}
    rid = db("jobs", "submit", "--no-wait", "--json", json.dumps(body))["run_id"]
    print(json.dumps({"run_id": rid, "folder": folder}))
