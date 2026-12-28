import json, subprocess, sys, time, tempfile
P = "my-aws"; U = "amr.ali@databricks.com"
APP = "https://inspire-gen-c70-7474654331476930.aws.databricksapps.com"
BASE = f"/Workspace/Users/{U}/inspire_gen_c70/walks"
script, name, *extra = sys.argv[1:]
stamp = time.strftime("%Y%m%dT%H%M%SZ", time.gmtime())
ws = f"{BASE}/{name}_{stamp}"
import os
here = os.path.dirname(os.path.abspath(__file__))
subprocess.run(["databricks", "workspace", "import-dir", here, ws + "/_scripts", "--overwrite", "--profile", P], check=True, stdout=subprocess.DEVNULL)
spec = {"run_name": f"inspire c71 walk {name}", "tasks": [{"task_key": "walk", "environment_key": "e", "spark_python_task": {
    "python_file": ws + "/_scripts/walk_job.py", "parameters": [ws + "/_scripts", script, ws, APP, *extra]}}],
    "environments": [{"environment_key": "e", "spec": {"client": "4"}}]}
f = tempfile.NamedTemporaryFile("w", suffix=".json", delete=False); json.dump(spec, f); f.close()
out = subprocess.run(["databricks", "jobs", "submit", "--no-wait", "--json", "@" + f.name, "--profile", P, "-o", "json"], capture_output=True, text=True)
print(out.stdout, out.stderr, ws)
