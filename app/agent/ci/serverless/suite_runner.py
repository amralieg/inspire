# Databricks notebook source
# COMMAND ----------
import subprocess, tarfile, sys, os
dbutils.widgets.text("workdir", "")
w = dbutils.widgets.get("workdir")
d = "/tmp/inspire_suite"
os.makedirs(d, exist_ok=True)
tarfile.open(w + "/src.tgz").extractall(d)
env = dict(os.environ, PSYCOPG_IMPL="python", PYTHONPATH=d + "/app/agent:" + d)
p = subprocess.run([sys.executable, "-m", "pytest", "-q", "-p", "no:cacheprovider", "--timeout=600", "-rfE", "--tb=line", "app/agent/tests"], cwd=d, capture_output=True, text=True, env=env)
out = (p.stdout + p.stderr)
open(w + "/out.txt", "w").write(out)
lines = [l for l in out.splitlines() if l.strip()]
sel = [l[:220] for l in lines if l.startswith(("FAILED", "ERROR", "E  "))][:12]
dbutils.notebook.exit(("rc=%d | %s\n" % (p.returncode, lines[-1] if lines else "no output") + "\n".join(sel) + "\nTAIL:\n" + "\n".join(l[:200] for l in lines[-6:]))[:4500])
