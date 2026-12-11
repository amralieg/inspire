#!/usr/bin/env python3
"""Submit the full Inspire CI for one commit as ONE serverless run on my-uae, one task per shard.
usage: submit_ci.py <git ref or sha> [--only suite,suite] [--label text]
No notifications are ever set (email_notifications {} and no webhooks)."""
import json, subprocess, sys, time, argparse, os
P = "my-uae"
WS = "/Workspace/Users/amr.ali@databricks.com/inspire_ci/c47"
REPO = os.path.expanduser("~/workspace/inspire")
SHARDS = {"python": 16, "backend": 4, "frontend": 32, "funit": 6, "shell": 12, "installer": 1, "checks": 1}
ap = argparse.ArgumentParser(); ap.add_argument("ref"); ap.add_argument("--only", default=""); ap.add_argument("--label", default="")
ap.add_argument("--shards", default="", help="override e.g. frontend=24,python=20")
ap.add_argument("--uifile", default="", help="run one frontend ui test file (diagnostic)")
ap.add_argument("--regen", action="store_true", help="regenerate dist/embed/notebooks/bundle; writes regen.patch.gz")
a = ap.parse_args()
for kv in filter(None, a.shards.split(",")):
    k, v = kv.split("="); SHARDS[k] = int(v)
sha = subprocess.check_output(["git", "-C", REPO, "rev-parse", a.ref], text=True).strip()
here = os.path.dirname(os.path.abspath(__file__))
files = {"ci_task.sh": os.path.join(here, "ci_task.sh"), "ci_task.py": os.path.join(here, "ci_task.py"),
         "leak_scan.py": os.path.join(here, "..", "..", "release", "tools", "leak_scan.py"),
         "loopdiag.mjs": os.path.join(here, "loopdiag.mjs")}
stamp = time.strftime("%Y%m%dT%H%M%SZ", time.gmtime())
out = f"{WS}/results/{sha[:10]}_{stamp}"
cid = f"{out}/ci"  # per-run copy: never overwrite a script a running task is reading
subprocess.check_call(["databricks", "workspace", "mkdirs", cid, "-p", P])
for f, src in files.items():
    subprocess.check_call(["databricks", "workspace", "import", f"{cid}/{f}", "--file", src, "--format", "RAW", "--overwrite", "-p", P])
only = set(filter(None, a.only.split(",")))
tasks = []
if a.regen:
    tasks.append({"task_key": "regen", "environment_key": "e", "timeout_seconds": 3600,
                  "spark_python_task": {"python_file": f"{cid}/ci_task.py", "parameters": [sha, "regen", "1", "1", out, cid]}})
    only = {"__none__"}
if a.uifile:
    tasks.append({"task_key": "uifile", "environment_key": "e", "timeout_seconds": 3600,
                  "spark_python_task": {"python_file": f"{cid}/ci_task.py", "parameters": [sha, "uifile", a.uifile, "1", out, cid]}})
    only = {"__none__"}
for suite, n in SHARDS.items():
    if only and suite not in only: continue
    for i in range(1, n + 1):
        tasks.append({"task_key": f"{suite}_{i}of{n}", "environment_key": "e", "timeout_seconds": 5400,
                      "spark_python_task": {"python_file": f"{cid}/ci_task.py", "parameters": [sha, suite, str(i), str(n), out, cid]}})
body = {"run_name": f"inspire c47 CI {sha[:10]} {a.label}".strip(), "email_notifications": {}, "webhook_notifications": {},
        "notification_settings": {"no_alert_for_skipped_runs": True, "no_alert_for_canceled_runs": True},
        "timeout_seconds": 7200, "tasks": [{**t, "max_retries": 0, "disable_auto_optimization": True} for t in tasks], "environments": [{"environment_key": "e", "spec": {"client": "4"}}]}
# max_retries 0 + disable_auto_optimization: serverless retries a failed task unless both are set, and a retried shard hides its first red
r = json.loads(subprocess.check_output(["databricks", "jobs", "submit", "--no-wait", "-p", P, "--json", json.dumps(body)], text=True))
rec = {"run_id": r["run_id"], "sha": sha, "ref": a.ref, "label": a.label, "tasks": len(tasks), "results": out, "submitted": stamp}
print(json.dumps(rec))
with open(os.path.join(here, "runs.jsonl"), "a") as fh: fh.write(json.dumps(rec) + "\n")
