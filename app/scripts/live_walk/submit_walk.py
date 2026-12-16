# Submit one walk as a serverless job (environment version 4) and print the run id.
# Usage: submit_walk.py --profile P --app APP_URL --base WORKSPACE_FOLDER SCRIPT NAME [script args...]
import argparse, json, os, subprocess, tempfile, time


def job_spec(name, ws, app, script, extra):
    # max_retries 0: a red walk must not be run again by the platform (a second run repeats every start the first one made and overwrites walk.log).
    return {"run_name": f"live walk {name}", "tasks": [{"task_key": "walk", "max_retries": 0, "environment_key": "e", "spark_python_task": {
        "python_file": ws + "/_scripts/walk_job.py", "parameters": [ws + "/_scripts", script, ws, app, *extra]}}],
        "environments": [{"environment_key": "e", "spec": {"client": "4"}}]}


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--profile", required=True)
    ap.add_argument("--app", required=True)
    ap.add_argument("--base", required=True, help="workspace folder that receives scripts and results")
    ap.add_argument("script")
    ap.add_argument("name")
    ap.add_argument("extra", nargs="*", default=[])
    a, rest = ap.parse_known_args(); a.extra += rest
    ws = f"{a.base}/{a.name}_{time.strftime('%Y%m%dT%H%M%SZ', time.gmtime())}"
    here = os.path.dirname(os.path.abspath(__file__))
    subprocess.run(["databricks", "workspace", "import-dir", here, ws + "/_scripts", "--overwrite", "--profile", a.profile],
                   check=True, stdout=subprocess.DEVNULL)
    spec = job_spec(a.name, ws, a.app, a.script, a.extra)
    f = tempfile.NamedTemporaryFile("w", suffix=".json", delete=False); json.dump(spec, f); f.close()
    out = subprocess.run(["databricks", "jobs", "submit", "--no-wait", "--json", "@" + f.name, "--profile", a.profile, "-o", "json"],
                         capture_output=True, text=True)
    print(out.stdout, out.stderr, "RESULTS", ws)
