# Databricks notebook source
# COMMAND ----------
import subprocess, tarfile, sys, os, tempfile
dbutils.widgets.text("workdir", "")
dbutils.widgets.text("shard", "0")
dbutils.widgets.text("shards", "1")
w = dbutils.widgets.get("workdir")
shard, shards = int(dbutils.widgets.get("shard")), int(dbutils.widgets.get("shards"))
d = tempfile.mkdtemp(prefix="inspire_suite_%d_" % shard)
tarfile.open(w + "/src.tgz").extractall(d)
sys.path.insert(0, d + "/app/agent/ci/serverless")
import suite_lib
ctx = dbutils.notebook.entry_point.getDbutils().notebook().getContext()
env = suite_lib.with_credentials(dict(os.environ, PSYCOPG_IMPL="python", PYTHONPATH=d + "/app/agent:" + d), ctx.apiUrl().get(), ctx.apiToken().get())
env, have = suite_lib.provide(env)
suite_lib.with_git_index(d)
print(suite_lib.capability_line(have))
files = suite_lib.shard_files(d, shard, shards)
rc, out = suite_lib.stream([sys.executable, "-m", "pytest"] + suite_lib.pytest_args(suite_lib.tier_ids(have), files), w + "/out_%d.txt" % shard, cwd=d, env=env)
lines = [l for l in out.splitlines() if l.strip()]
sel = [l[:220] for l in lines if l.startswith(("FAILED", "ERROR", "E  "))][:12]
print("\n".join(sel))
dbutils.notebook.exit("shard %d/%d " % (shard, shards) + suite_lib.finish(rc, out))
