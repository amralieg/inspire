#!/usr/bin/env python3
"""C47-CI-05 / REQ-761-c27 (D-C47-03): rerun ONLY the python test files whose subject is loopback on a one-time classic job cluster,
where 127.0.0.1 / ::1 work, so the tests run with INSPIRE_TEST_HOST unset (the real loopback). One ephemeral single-node cluster
(num_workers 0, Standard_D8ds_v5), created by this run and gone when it ends. No all-purpose cluster, no notifications, no webhooks.
usage: python3.12 classic_rerun.py [sha=10c97ed1999de911ecd7813aa7d26c7ca5b7436b] [--dry-run]"""
import json, subprocess, sys, time, os
P, WS = "my-uae", "/Workspace/Users/amr.ali@databricks.com/inspire_ci/c47"
args = [a for a in sys.argv[1:] if not a.startswith("--")]
sha = args[0] if args else "10c97ed1999de911ecd7813aa7d26c7ca5b7436b"
FILES = ["tests/unit/v229_genie_relay_stream_test.py", "tests/unit/v230_genie_relay_live_log_test.py",
         "tests/unit/v230_genie_output_cap_test.py", "tests/unit/v220_genie_crash_test.py"]
TASK = r'''
import subprocess, sys, os, pathlib, re
sha, outdir, files = sys.argv[1], sys.argv[2], sys.argv[3:]
SH = """set -uo pipefail
export PSYCOPG_IMPL=python TZ=UTC LANG=C.UTF-8 LC_ALL=C.UTF-8 PYTHONUTF8=1 CI=1 NO_COLOR=1; unset FORCE_COLOR INSPIRE_TEST_HOST
W=$HOME/ci; mkdir -p $W; cd $W; echo "test host ${INSPIRE_TEST_HOST:-127.0.0.1} (classic: loopback allowed)"
python3 -c "import socket; s=socket.socket(); s.bind(('127.0.0.1',0)); s.listen(1); c=socket.create_connection(s.getsockname(),2); print('loopback ok', s.getsockname())"
git init -q repo && cd repo && git remote add origin https://github.com/amralieg/inspire.git
git fetch -q --depth 1 --filter=blob:none origin $SHA && git checkout -q FETCH_HEAD || exit 90
R=$PWD; PYV=$(grep -oP 'PYTHON_VERSION:\\s*"\\K[0-9.]+' .github/workflows/ci.yml)
PYDEPS=$(python3 - <<'PY'
import re
t=open('.github/workflows/ci.yml').read()
print(' '.join(re.search(r'PY_DEPS: >-\\n((?:\\s{4}.*\\n)+)',t).group(1).split()))
PY
)
pip install -q uv && uv python install -q $PYV 3.13 && uv venv -q -p $PYV $W/venv && . $W/venv/bin/activate && uv pip install -q $PYDEPS jsonschema || exit 91
export INSPIRE_PRE_314_PYTHON=$(uv python find 3.13)
NM=$(grep -oP 'NODE_VERSION:\\s*"\\K[0-9]+' .github/workflows/ci.yml); A=$(uname -m); case $A in aarch64) NA=arm64;; *) NA=x64;; esac
F=$(curl -fsS https://nodejs.org/dist/latest-v$NM.x/SHASUMS256.txt | grep -oE "node-v[0-9.]+-linux-$NA.tar.xz" | head -1)
curl -fsSL https://nodejs.org/dist/latest-v$NM.x/$F | tar -xJ -C $W && export PATH=$W/${F%.tar.xz}/bin:$PATH
cd app/agent && python -m pytest -q --color=no -rfE -p no:cacheprovider --timeout=600 --durations=10 "$@"
"""
p = subprocess.run(["bash", "-c", SH, "x"] + files, env={**os.environ, "SHA": sha}, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
log = re.sub(r"\x1b\[[0-9;]*m", "", p.stdout)
out = pathlib.Path(outdir); out.mkdir(parents=True, exist_ok=True); (out / "classic_loopback.log").write_text(log)
print(log[-6000:])
if p.returncode: raise SystemExit(f"red rc={p.returncode}")
'''
stamp = time.strftime("%Y%m%dT%H%M%SZ", time.gmtime())
out = f"{WS}/results/{sha[:10]}_classic_{stamp}"
body = {"run_name": f"inspire c47 CI-05 classic loopback {sha[:10]}", "email_notifications": {}, "webhook_notifications": {},
        "notification_settings": {"no_alert_for_skipped_runs": True, "no_alert_for_canceled_runs": True}, "timeout_seconds": 3600,
        "tasks": [{"task_key": "classic_loopback", "timeout_seconds": 3000,
                   "new_cluster": {"spark_version": "16.4.x-scala2.12", "node_type_id": "Standard_D8ds_v5", "num_workers": 0,
                                   "data_security_mode": "SINGLE_USER", "spark_conf": {"spark.databricks.cluster.profile": "singleNode", "spark.master": "local[*]"},
                                   "custom_tags": {"ResourceClass": "SingleNode"}},
                   "spark_python_task": {"python_file": f"{out}/classic_task.py", "parameters": [sha, out] + FILES}}]}
if "--dry-run" in sys.argv: print(json.dumps(body, indent=1)); sys.exit(0)
subprocess.check_call(["databricks", "workspace", "mkdirs", out, "-p", P])
tmp = os.path.join(os.environ.get("TMPDIR", "/tmp"), f"classic_task_{stamp}.py"); open(tmp, "w").write(TASK)
subprocess.check_call(["databricks", "workspace", "import", f"{out}/classic_task.py", "--file", tmp, "--format", "RAW", "--overwrite", "-p", P])
r = json.loads(subprocess.check_output(["databricks", "jobs", "submit", "--no-wait", "-p", P, "--json", json.dumps(body)], text=True))
print(json.dumps({"run_id": r["run_id"], "sha": sha, "results": out}))
