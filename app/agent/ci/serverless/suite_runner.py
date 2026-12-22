# Databricks notebook source
# COMMAND ----------
import subprocess, tarfile, sys, os
dbutils.widgets.text("workdir", "")
w = dbutils.widgets.get("workdir")
d = "/tmp/inspire_suite"
os.makedirs(d, exist_ok=True)
tarfile.open(w + "/src.tgz").extractall(d)
sys.path.insert(0, d + "/app/agent/ci/serverless")
import suite_lib
ctx = dbutils.notebook.entry_point.getDbutils().notebook().getContext()
env = suite_lib.with_credentials(dict(os.environ, PSYCOPG_IMPL="python", PYTHONPATH=d + "/app/agent:" + d), ctx.apiUrl().get(), ctx.apiToken().get())
env, have = suite_lib.provide(env)
p = subprocess.run([sys.executable, "-m", "pytest"] + suite_lib.pytest_args(suite_lib.tier_ids(have)), cwd=d, capture_output=True, text=True, env=env)
out = (p.stdout + p.stderr)
open(w + "/out.txt", "w").write(out)
lines = [l for l in out.splitlines() if l.strip()]
sel = [l[:220] for l in lines if l.startswith(("FAILED", "ERROR", "E  "))][:12]
print("\n".join(sel))
dbutils.notebook.exit(suite_lib.finish(p.returncode, out))
