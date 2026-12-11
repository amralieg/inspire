#!/usr/bin/env python3
"""Submit scale_estate.py as one serverless job (runs as the caller). usage: submit_estate.py [-- script args]"""
import json, subprocess, sys, time, os
P = "my-uae"; HERE = os.path.dirname(os.path.abspath(__file__))
WS = "/Workspace/Users/amr.ali@databricks.com/inspire_c47/walks/scale_estate_" + time.strftime("%Y%m%dT%H%M%SZ", time.gmtime())
def db(*a): return subprocess.check_output(["databricks", *a, "-p", P], text=True)
db("workspace", "mkdirs", WS)
db("workspace", "import", f"{WS}/scale_estate.py", "--file", f"{HERE}/scale_estate.py", "--format", "RAW", "--overwrite")
body = {"run_name": "inspire c47 scale estate", "email_notifications": {}, "webhook_notifications": {}, "timeout_seconds": 5400,
 "tasks": [{"task_key": "t", "environment_key": "e", "max_retries": 0, "disable_auto_optimization": True, "spark_python_task": {"python_file": f"{WS}/scale_estate.py", "parameters": sys.argv[1:]}}],
 "environments": [{"environment_key": "e", "spec": {"client": "4"}}]}
print(json.loads(db("jobs", "submit", "--no-wait", "--json", json.dumps(body)))["run_id"])
