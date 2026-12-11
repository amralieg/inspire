#!/usr/bin/env python3
"""Submit one serverless walk on my-uae and (by default) wait and print its results.

usage: submit_walk.py <script.mjs> [--app URL] [--label text] [--no-wait] [-- script args...]
Results: $WALK_WS (default /Workspace/Users/<current user>/inspire_c47/walks)/<label>_<stamp>/ (results.json, shots/, walk.log).
No notifications: email_notifications {} and no webhooks. The walk SP token is minted inside the job.
"""
import argparse, json, os, subprocess, sys, time

P = "my-uae"
HERE = os.path.dirname(os.path.abspath(__file__))
APP = "https://inspire-rc2g-uae-3642885996758754.14.azure.databricksapps.com"


def db(*a, parse=True):
    o = subprocess.check_output(["databricks", *a, "-p", P], text=True)
    return json.loads(o) if parse and o.strip() else o


WS = os.environ.get("WALK_WS") or f"/Workspace/Users/{db('current-user', 'me')['userName']}/inspire_c47/walks"   # WALK_WS overrides; default is the current user
argv = sys.argv[1:]
rest = []
if "--" in argv:
    i = argv.index("--"); argv, rest = argv[:i], argv[i + 1:]
ap = argparse.ArgumentParser(); ap.add_argument("script"); ap.add_argument("--app", default=APP)
ap.add_argument("--label", default=""); ap.add_argument("--no-wait", action="store_true"); ap.add_argument("--timeout", type=int, default=5400)
a = ap.parse_args(argv)
stamp = time.strftime("%Y%m%dT%H%M%SZ", time.gmtime())
label = a.label or a.script.removesuffix(".mjs")
out = f"{WS}/{label}_{stamp}"
sd = f"{out}/_scripts"  # per-run copy: never overwrite a script a running task reads
db("workspace", "mkdirs", sd, parse=False)
for f in sorted(os.listdir(HERE)):
    if f.endswith((".mjs", ".sh")) or f == "walk_job.py":
        db("workspace", "import", f"{sd}/{f}", "--file", os.path.join(HERE, f), "--format", "RAW", "--overwrite", parse=False)
body = {"run_name": f"inspire c47 walk {label}", "email_notifications": {}, "webhook_notifications": {},
        "notification_settings": {"no_alert_for_skipped_runs": True, "no_alert_for_canceled_runs": True},
        "timeout_seconds": a.timeout,
        "tasks": [{"task_key": "walk", "environment_key": "e", "timeout_seconds": a.timeout, "max_retries": 0, "disable_auto_optimization": True,
                   "spark_python_task": {"python_file": f"{sd}/walk_job.py", "parameters": [sd, a.script, out, a.app, *rest]}}],
        "environments": [{"environment_key": "e", "spec": {"client": "4"}}]}
run_id = db("jobs", "submit", "--no-wait", "--json", json.dumps(body))["run_id"]
rec = {"run_id": run_id, "script": a.script, "label": label, "out": out, "args": rest, "submitted": stamp}
with open(os.path.join(HERE, "walks.jsonl"), "a") as fh:
    fh.write(json.dumps(rec) + "\n")
print("SUBMITTED " + json.dumps(rec), flush=True)
if a.no_wait:
    sys.exit(0)
while True:
    r = db("jobs", "get-run", str(run_id), "-o", "json")
    if r["state"].get("life_cycle_state") in ("TERMINATED", "SKIPPED", "INTERNAL_ERROR"):
        break
    time.sleep(30)
t = r["tasks"][0]
print(f"run {run_id} {r['state'].get('result_state')} in {t.get('execution_duration', 0) // 1000} s; task run {t['run_id']}")
try:
    res = json.loads(db("workspace", "export", f"{out}/results.json", "--format", "AUTO", parse=False))
    for row in res["rows"]:
        print(row.get("rag"), row["id"], {k: row.get(k) for k in ("error", "consoleErrors", "pageErrors", "badResponses") if row.get(k)})
except Exception as exc:
    print(f"no results.json ({exc}); walk.log:")
    try:
        print(db("workspace", "export", f"{out}/walk.log", "--format", "AUTO", parse=False)[-6000:])
    except Exception:
        out_ = db("jobs", "get-run-output", str(t["run_id"]), "-o", "json")
        print((out_.get("error") or "") + "\n" + (out_.get("error_trace") or "")[-3000:] + "\n" + (out_.get("logs") or "")[-4000:])
sys.exit(0 if r["state"].get("result_state") == "SUCCESS" else 1)
