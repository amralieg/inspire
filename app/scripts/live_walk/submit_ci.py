# Submit targeted frontend tests as one serverless job (environment version 4) and print the run id.
# Usage: submit_ci.py --profile P --base /Workspace/... --ref GIT_REF TESTFILE...   (TESTFILE relative to app/frontend)
import argparse, json, os, subprocess, tempfile, time
ap = argparse.ArgumentParser()
ap.add_argument("--profile", required=True); ap.add_argument("--base", required=True); ap.add_argument("--ref", required=True)
ap.add_argument("tests", nargs="+")
a = ap.parse_args()
here = os.path.dirname(os.path.abspath(__file__)); root = subprocess.check_output(["git", "rev-parse", "--show-toplevel"], cwd=here, text=True).strip()
ws = f"{a.base}/ci_{time.strftime('%Y%m%dT%H%M%SZ', time.gmtime())}"; d = tempfile.mkdtemp()
tgz = subprocess.run(f"git archive {a.ref} app/frontend app/backend app/scripts app/shared app/agent/agent/app_shell app/package.json app/package-lock.json ':!app/frontend/dist' | gzip",
                     shell=True, cwd=root, capture_output=True, check=True).stdout
for i in range(0, len(tgz), 8_000_000):
    open(f"{d}/src.tgz.part{i // 8_000_000:02d}", "wb").write(tgz[i:i + 8_000_000])
for n in ("ci_task.sh", "ci_job.py", "ci_loopback.mjs"):
    open(f"{d}/{n}", "wb").write(open(f"{here}/{n}", "rb").read())
subprocess.run(["databricks", "workspace", "import-dir", d, ws + "/parts", "--overwrite", "--profile", a.profile], check=True, stdout=subprocess.DEVNULL)
spec = {"run_name": "ci " + " ".join(os.path.basename(t) for t in a.tests), "tasks": [{"task_key": "ci", "environment_key": "e", "spark_python_task": {
    "python_file": ws + "/parts/ci_job.py", "parameters": [ws + "/parts", ws + "/out", *a.tests]}}],
    "environments": [{"environment_key": "e", "spec": {"client": "4"}}]}
f = tempfile.NamedTemporaryFile("w", suffix=".json", delete=False); json.dump(spec, f); f.close()
out = subprocess.run(["databricks", "jobs", "submit", "--no-wait", "--json", "@" + f.name, "--profile", a.profile, "-o", "json"], capture_output=True, text=True)
print(out.stdout, out.stderr, "RESULTS", ws)
