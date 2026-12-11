#!/usr/bin/env python3
"""Upgrade test v1.6.0 -> a new SHA on my-uae (REQ-UPG-01). Scratch App inspire-c47-upg, schema _inspire_c47_upg.
usage: upgrade_test.py install160     # install the v1.6.0 GitHub release (online installer, as a user would)
       upgrade_test.py seed           # seed a session through the App API (submit_walk.py upg_seed.mjs); state in UPG_STATE
       upgrade_test.py upgrade [sha]  # install_sha.py <sha> (default integ47g 88c4b6bd286d) over the same App and schema
       upgrade_test.py verify         # submit_walk.py upg_recon.mjs, then the seeded session and runs must still be listed
Set UPG_DRY=1 to print the commands instead of running them. No notifications on any job.
"""
import json, os, subprocess, sys, time
P = "my-uae"; ME = "amr.ali@databricks.com"
APP = "inspire-c47-upg"; SCHEMA = "inspire_kinds_rc7._inspire_c47_upg"
HERE = os.path.dirname(os.path.abspath(__file__))
SHA = "88c4b6bd286d"; STATE = os.environ.get("UPG_STATE", os.path.join(HERE, "upgrade_state.json"))
LISTS = ("/api/inspire/implement/runs", "/api/inspire/implement/history", "/api/inspire/portfolio")
def db(*a, parse=True):
    o = subprocess.check_output(["databricks", *a, "-p", P], text=True)
    return json.loads(o) if parse and o.strip() else o
def install160():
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
            "tasks": [{"task_key": "install", "environment_key": "i", "timeout_seconds": 3600, "max_retries": 0, "disable_auto_optimization": True,
                       "notebook_task": {"notebook_path": f"{folder}/inspire_installer".removeprefix("/Workspace"), "source": "WORKSPACE", "base_parameters": {"02_data_catalogs_inspire_may_read": "inspire_kinds_rc7"}}}],
            "environments": [{"environment_key": "i", "spec": {"client": "2"}}]}
    rid = db("jobs", "submit", "--no-wait", "--json", json.dumps(body))["run_id"]
    print(json.dumps({"run_id": rid, "folder": folder}))


def run(cmd):
    if os.environ.get("UPG_DRY"):
        print("DRY " + " ".join(cmd)); return "SUBMITTED " + json.dumps({"out": "/dry/out", "run_id": 0})
    return subprocess.check_output(cmd, text=True)


def seed():
    o = run([sys.executable, os.path.join(HERE, "submit_walk.py"), "upg_seed.mjs", "--label", "upg_seed", "--", "--phase", "discover"])
    out = json.loads(next(l for l in o.splitlines() if l.startswith("SUBMITTED ")).split(" ", 1)[1])["out"]
    r = {"session": "dry", "body": {}} if os.environ.get("UPG_DRY") else json.loads(db("workspace", "export", f"{out}/seed_discover.json", "--format", "AUTO", parse=False))
    if r.get("status") != 200 and not os.environ.get("UPG_DRY"):
        sys.exit(f"SEED FAILED: /api/run answered {r.get('status')}: {str(r.get('body'))[:300]}")
    b = r["body"] if isinstance(r["body"], dict) else {}
    st = {"session": r["session"], "run_id": str(b.get("run_id") or b.get("runId") or ""), "out": out}
    json.dump(st, open(STATE, "w")); print("SEEDED " + json.dumps(st))


def upgrade(sha=SHA):
    run([sys.executable, os.path.join(HERE, "install_sha.py"), sha, "--app", APP, "--schema", SCHEMA, "--may-read", "inspire_kinds_rc7"])


def survived(st, recon):
    """[(check, ok)]: every list endpoint answers 200 and the seeded session (and run id, if the API gave one) is still listed."""
    texts = {p: (recon.get(p) or {}).get("body", "") for p in LISTS}
    rows = [(f"{p} 200", (recon.get(p) or {}).get("status") == 200) for p in LISTS]
    rows.append((f"session {st['session']} listed", any(st["session"] in t for t in texts.values())))
    if st.get("run_id"):
        rows.append((f"run {st['run_id']} listed", any(st["run_id"] in t for t in texts.values())))
    return rows


def verify():
    if not os.path.exists(STATE):
        sys.exit(f"NO SEED STATE at {STATE}: run `upgrade_test.py seed` before verify")
    st = json.load(open(STATE))
    o = run([sys.executable, os.path.join(HERE, "submit_walk.py"), "upg_recon.mjs", "--label", "upg_verify"])
    out = json.loads(next(l for l in o.splitlines() if l.startswith("SUBMITTED ")).split(" ", 1)[1])["out"]
    recon = {} if os.environ.get("UPG_DRY") else json.loads(db("workspace", "export", f"{out}/recon.json", "--format", "AUTO", parse=False))
    rows = [("DRY", True)] if os.environ.get("UPG_DRY") else survived(st, recon)
    for n, ok in rows: print(("PASS " if ok else "FAIL ") + n)
    sys.exit(0 if all(ok for _, ok in rows) else 1)


if __name__ == "__main__":
    {"install160": install160, "seed": seed, "upgrade": upgrade, "verify": verify}[sys.argv[1]](*sys.argv[2:])
