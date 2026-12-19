#!/usr/bin/env python3
"""Run a repo test suite as a Databricks serverless job (no cluster), pinned to one commit.

  serverless_ci.py --profile P --sha S --suite py|installer|backend|shell|frontend [--shard i/n] [--files globs] [--no-wait]

The repo is private and no token may reach a job, so the submitter uploads `git archive S` as one workspace file
(skipped when the SHA folder already exists) and the runner notebook copies it to a run-local folder.
"""
import argparse
import json
import os
import re
import subprocess
import sys
import tempfile
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "live_walk"))
from submit_walk import CLASSIC_MAX_WORKERS  # noqa: E402  (REQ-761-c27: one cap for the walk and the CI script)
from serverless_ci_runner import PIP_DEPS, SUITES, TAIL_LINES, TEST_TIMEOUT, preflight, drop_mentioning, drop_unimportable, dropped_error, import_probe, init_git, parse_shard, run, shard_files, summarize  # noqa: E402,F401

RUNNER_FILE = os.path.join(HERE, "serverless_ci_runner.py")
BASE_DIR = "inspire_ci"
ENV_VERSION = "3"
CLUSTER_KEYS = ("new_cluster", "existing_cluster_id", "job_cluster_key", "job_clusters")


# D-GATES: the full Python suite measured 72 min on serverless; a 40-50 min budget killed it at 41% (exit 143). One budget per suite.
DEFAULT_TIMEOUT_S = 3000
SUITE_TIMEOUT_S = {"py": 5400}  # 72 min measured + 25% headroom


def suite_timeout(suite):
    return SUITE_TIMEOUT_S.get(suite, DEFAULT_TIMEOUT_S)


def parse_args(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--profile", required=True, help="Databricks CLI profile")
    ap.add_argument("--sha", required=True, help="full 40-hex commit to test")
    ap.add_argument("--suite", required=True, choices=SUITES)
    ap.add_argument("--shard", default="1/1", help="i/n, 1-based")
    ap.add_argument("--files", default="", help="comma-separated globs narrowing the suite's files")
    ap.add_argument("--repo", default=".", help="git checkout that holds the SHA")
    ap.add_argument("--timeout", type=int, default=None, help="run timeout in seconds (default: suite_timeout(suite), D-GATES)")
    ap.add_argument("--no-wait", action="store_true", help="print the run id and exit")
    ap.add_argument("--classic-node-type", help="REQ-761-c27: run on an ephemeral job cluster (autoscale 1..%d, ends with the run) instead of serverless" % CLASSIC_MAX_WORKERS)
    ap.add_argument("--classic-spark-version", default="15.4.x-scala2.12")
    args = ap.parse_args(argv)
    if args.timeout is None:
        args.timeout = suite_timeout(args.suite)
    if not re.fullmatch(r"[0-9a-f]{40}", args.sha):
        ap.error("--sha must be a full 40-hex commit id")
    try:
        parse_shard(args.shard)
    except ValueError as e:
        ap.error(str(e))
    return args


def build_payload(sha, suite, shard, files, notebook_path, snapshot_path, timeout=DEFAULT_TIMEOUT_S, classic=None):
    """The runs/submit body: serverless (environment spec, no cluster) unless `classic` (node_type_id, spark_version) asks for an
    ephemeral job cluster capped at CLASSIC_MAX_WORKERS (REQ-761-c27); SHA pinned in name and parameters."""
    if not re.fullmatch(r"[0-9a-f]{40}", sha or ""):
        raise ValueError("payload needs the full SHA")
    i, n = parse_shard(shard)
    if timeout <= TEST_TIMEOUT:
        raise ValueError("job timeout %ds must exceed the per-test timeout %ds" % (timeout, TEST_TIMEOUT))
    task = {
        "task_key": "ci",
        "notebook_task": {
            "notebook_path": notebook_path,
            "source": "WORKSPACE",
            "base_parameters": {"sha": sha, "suite": suite, "shard": shard, "files": files, "snapshot": snapshot_path},
        },
    }
    payload = {"run_name": "inspire-ci %s %d/%d %s" % (suite, i, n, sha[:8]), "timeout_seconds": timeout, "tasks": [task]}
    if classic:
        task["new_cluster"] = {"spark_version": classic["spark_version"], "node_type_id": classic["node_type_id"],
                               "autoscale": {"min_workers": 1, "max_workers": CLASSIC_MAX_WORKERS}}
        task["libraries"] = [{"pypi": {"package": d}} for d in PIP_DEPS]
    else:
        task["environment_key"] = "ci"
        payload["environments"] = [{"environment_key": "ci", "spec": {"environment_version": ENV_VERSION, "dependencies": list(PIP_DEPS)}}]
    return payload


def check_payload(p, classic=False):
    """Reject a payload that is not serverless (or, with classic=True, not one capped new_cluster) or does not pin a SHA."""
    task = (p.get("tasks") or [{}])[0]
    if classic:
        mx = (task.get("new_cluster") or {}).get("autoscale", {}).get("max_workers")
        if not isinstance(mx, int) or mx > CLASSIC_MAX_WORKERS or any(k in p or k in task for k in CLUSTER_KEYS if k != "new_cluster"):
            raise ValueError("classic payload needs one new_cluster autoscaled to at most %d workers" % CLASSIC_MAX_WORKERS)
    else:
        for key in CLUSTER_KEYS:
            if key in p or key in task:
                raise ValueError("payload carries a cluster spec (%s); CI runs are serverless only" % key)
        if not p.get("environments") or not task.get("environment_key"):
            raise ValueError("payload has no serverless environment spec")
    sha = (task.get("notebook_task", {}).get("base_parameters") or {}).get("sha", "")
    if not re.fullmatch(r"[0-9a-f]{40}", sha):
        raise ValueError("payload does not pin a full SHA")
    return p


class Cli:
    """The only network layer: the Databricks CLI with a profile. Tests replace it with a fake."""

    def __init__(self, profile):
        self.profile = profile

    def _run(self, args, check=True):
        p = subprocess.run(["databricks", "--profile", self.profile] + args, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
        if check and p.returncode:
            raise RuntimeError("databricks %s failed: %s" % (" ".join(args[:3]), p.stderr.strip()[-500:]))
        return p

    def me(self):
        return json.loads(self._run(["current-user", "me", "-o", "json"]).stdout)["userName"]

    def exists(self, path):
        return self._run(["workspace", "get-status", path], check=False).returncode == 0

    def mkdirs(self, path):
        self._run(["workspace", "mkdirs", path])

    def upload(self, path, local):
        self._run(["workspace", "import", path, "--file", local, "--format", "AUTO", "--overwrite"])

    def import_notebook(self, path, local):
        self._run(["workspace", "import", path, "--file", local, "--format", "SOURCE", "--language", "PYTHON", "--overwrite"])

    def post(self, path, body):
        return json.loads(self._run(["api", "post", path, "--json", json.dumps(body)]).stdout)

    def get(self, path):
        return json.loads(self._run(["api", "get", path]).stdout)


def archive(repo, sha, dest):
    with open(dest, "wb") as out:
        a = subprocess.Popen(["git", "-C", repo, "archive", sha], stdout=subprocess.PIPE)
        g = subprocess.Popen(["gzip"], stdin=a.stdout, stdout=out)
        a.stdout.close()
        if g.wait() or a.wait():
            raise RuntimeError("git archive %s failed" % sha)


def tree_paths(repo, sha):
    """Every file path of the commit, from git, before any run is created (REQ-1471)."""
    p = subprocess.run(["git", "-C", repo, "ls-tree", "-r", "--name-only", sha], stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    return None if p.returncode else p.stdout.splitlines()  # None: git cannot read the commit; the archive step then fails before any run


def submit(args, api, archiver=archive, lister=tree_paths):
    preflight(args.suite, args.shard, lister(args.repo, args.sha), args.files)
    me = api.me()
    base = "/Workspace/Users/%s/%s" % (me, BASE_DIR)
    snap_dir = "%s/snap/%s" % (base, args.sha)
    snapshot = snap_dir + "/repo.tgz"
    nb = "%s/runner/serverless_ci_runner" % base
    api.mkdirs(snap_dir)
    api.mkdirs(base + "/runner")
    if not api.exists(snapshot):
        with tempfile.TemporaryDirectory() as td:
            local = os.path.join(td, "repo.tgz")
            archiver(args.repo, args.sha, local)
            api.upload(snapshot, local)
    api.import_notebook(nb, RUNNER_FILE)
    classic = {"node_type_id": args.classic_node_type, "spark_version": args.classic_spark_version} if args.classic_node_type else None
    payload = check_payload(build_payload(args.sha, args.suite, args.shard, args.files, nb, snapshot, args.timeout, classic), bool(classic))
    return api.post("/api/2.2/jobs/runs/submit", payload)["run_id"]


def wait(api, run_id, poll=20):
    while True:
        st = api.get("/api/2.2/jobs/runs/get?run_id=%s" % run_id)["state"]
        if st.get("life_cycle_state") in ("TERMINATED", "SKIPPED", "INTERNAL_ERROR"):
            return st.get("result_state") == "SUCCESS", st
        time.sleep(poll)


def run_report(api, run_id):
    """Text of every task of a finished run: the task error (carries the pytest tail) or the notebook exit value."""
    out = []
    for t in api.get("/api/2.2/jobs/runs/get?run_id=%s" % run_id).get("tasks", []):
        o = api.get("/api/2.2/jobs/runs/get-output?run_id=%s" % t["run_id"])
        out.append("task %s %s\n%s" % (t["run_id"], t.get("state", {}).get("result_state"),
                                       o.get("error") or (o.get("notebook_output") or {}).get("result") or ""))
    return "\n".join(out)


def main(argv=None, api=None):
    args = parse_args(argv)
    api = api or Cli(args.profile)
    try:
        run_id = submit(args, api)
    except ValueError as e:
        print("NOT SUBMITTED: %s" % e, file=sys.stderr)
        return 2
    print("run_id=%s profile=%s suite=%s shard=%s sha=%s" % (run_id, args.profile, args.suite, args.shard, args.sha))
    if args.no_wait:
        return 0
    ok, st = wait(api, run_id)
    print("RESULT %s %s" % ("PASS" if ok else "FAIL", json.dumps(st)))
    print(run_report(api, run_id))
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
