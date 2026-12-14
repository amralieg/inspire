# Submit one walk as a serverless job (environment version 4) and print the run id.
# Usage: submit_walk.py --profile P --app APP_URL --base WORKSPACE_FOLDER SCRIPT NAME [script args...]
import argparse, json, os, subprocess, tempfile, time

ap = argparse.ArgumentParser()
ap.add_argument("--profile", required=True)
ap.add_argument("--app", required=True)
ap.add_argument("--base", required=True, help="workspace folder that receives scripts and results")
ap.add_argument("script")
ap.add_argument("name")
ap.add_argument("extra", nargs="*", default=[])
a, rest = ap.parse_known_args(); a.extra += rest
ws = f"{a.base}/{a.name}_{time.strftime('%Y%m%dT%H%M%SZ', time.gmtime())}"
fs = ws if ws.startswith("/Workspace/") else "/Workspace" + ws  # the job writes through the file system
here = os.path.dirname(os.path.abspath(__file__))
subprocess.run(["databricks", "workspace", "import-dir", here, ws + "/_scripts", "--overwrite", "--profile", a.profile],
               check=True, stdout=subprocess.DEVNULL)
spec = {"run_name": f"live walk {a.name}", "tasks": [{"task_key": "walk", "environment_key": "e", "spark_python_task": {
    "python_file": ws + "/_scripts/walk_job.py", "parameters": [fs + "/_scripts", a.script, fs, a.app, *a.extra]}}],
    "environments": [{"environment_key": "e", "spec": {"client": "4"}}]}
f = tempfile.NamedTemporaryFile("w", suffix=".json", delete=False); json.dump(spec, f); f.close()
out = subprocess.run(["databricks", "jobs", "submit", "--no-wait", "--json", "@" + f.name, "--profile", a.profile, "-o", "json"],
                     capture_output=True, text=True)
print(out.stdout, out.stderr, "RESULTS", ws)
