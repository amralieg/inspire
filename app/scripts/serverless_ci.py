#!/usr/bin/env python3
"""Run a repo test suite as a Databricks serverless job (no cluster), pinned to one commit.

  serverless_ci.py --profile P --sha S --suite py|installer|backend|shell|frontend [--shard i/n] [--files globs, at most 3 for a node suite] [--no-wait]
  serverless_ci.py gate [--sha S] [--repo R] [--profiles my-aws,my-uae,my-gcp] [--suites py,backend,shell,frontend] [--no-wait]
    REQ-1474: the per-merge gate. Submits the four CLAUDE.md section 3 suites (py in 4 shards) spread over the profiles, waits,
    prints one PASS|FAIL line per suite with its run ids and profiles, exits 0 only when every suite is TERMINATED SUCCESS.

The repo is private and no token may reach a job, so the submitter uploads `git archive S` as one workspace file
(skipped when the SHA folder already exists) and the runner notebook copies it to a run-local folder.
"""
import argparse
import hashlib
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
from serverless_ci_runner import CHROMIUM_PKG, NODE_SUITES, browser_name, NPM_CPU, PIP_DEPS, SUITES, node_deps_name, TAIL_LINES, TEST_TIMEOUT, preflight, drop_mentioning, drop_unimportable, dropped_error, import_probe, init_git, parse_shard, run, shard_files, summarize  # noqa: E402,F401

RUNNER_FILE = os.path.join(HERE, "serverless_ci_runner.py")
BASE_DIR = "inspire_ci"
ENV_VERSION = "3"
PART_BYTES = 40 * 1024 * 1024  # under the 50 MB workspace import cap
NPM_ENV = {"npm_config_replace_registry_host": "always"}  # the internal npm proxy rewrites tarball hosts (REQ-1528)
GATE_SUITES = ("py", "backend", "shell", "frontend")
GATE_PROFILES = ("my-aws", "my-uae", "my-gcp")
GATE_PY_SHARDS = 4
BARRED_PROFILES = ("my-adp",)  # Governor 18: the gate never loads my-adp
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


def build_payload(sha, suite, shard, files, notebook_path, snapshot_path, timeout=DEFAULT_TIMEOUT_S, classic=None, node_deps=""):
    """The runs/submit body: serverless (environment spec, no cluster) unless `classic` (node_type_id, spark_version) asks for an
    ephemeral job cluster capped at CLASSIC_MAX_WORKERS (REQ-761-c27); SHA pinned in name and parameters."""
    if not re.fullmatch(r"[0-9a-f]{40}", sha or ""):
        raise ValueError("payload needs the full SHA")
    i, n = parse_shard(shard)
    if timeout <= TEST_TIMEOUT:
        raise ValueError("job timeout %ds must exceed the per-test timeout %ds" % (timeout, TEST_TIMEOUT))
    task = {
        "task_key": "ci",
        "max_retries": 0,  # REQ-1474: a failed suite must report FAILED, not re-run and end TIMEDOUT
        "notebook_task": {
            "notebook_path": notebook_path,
            "source": "WORKSPACE",
            "base_parameters": {"sha": sha, "suite": suite, "shard": shard, "files": files, "snapshot": snapshot_path, "node_deps": node_deps},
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
    # git archive from a subdirectory emits only that subtree: always archive from the checkout's top level.
    top = subprocess.run(["git", "-C", repo, "rev-parse", "--show-toplevel"], check=True, capture_output=True, text=True).stdout.strip()
    with open(dest, "wb") as out:
        a = subprocess.Popen(["git", "-C", top, "archive", sha], stdout=subprocess.PIPE)
        g = subprocess.Popen(["gzip"], stdin=a.stdout, stdout=out)
        a.stdout.close()
        if g.wait() or a.wait():
            raise RuntimeError("git archive %s failed" % sha)


def tree_paths(repo, sha):
    """Every file path of the commit, from git, before any run is created (REQ-1471)."""
    p = subprocess.run(["git", "-C", repo, "ls-tree", "-r", "--name-only", sha], stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    return None if p.returncode else p.stdout.splitlines()  # None: git cannot read the commit; the archive step then fails before any run


def git_show(repo, sha, path):
    p = subprocess.run(["git", "-C", repo, "show", "%s:%s" % (sha, path)], stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if p.returncode:
        raise RuntimeError("git show %s:%s failed: %s" % (sha[:8], path, p.stderr.decode()[-300:]))
    return p.stdout


def build_node_modules(files, cpu, dest):
    """`npm ci` for linux/<cpu> from package.json + package-lock.json (dict name -> bytes) through the internal npm proxy, then tar node_modules.
    The job cannot reach that proxy, so the submitter builds it; --ignore-scripts keeps the build free of host-specific postinstall steps."""
    with tempfile.TemporaryDirectory() as td:
        for name, data in files.items():
            with open(os.path.join(td, name), "wb") as f:
                f.write(data)
        env = dict(os.environ, **NPM_ENV)
        for cmd in (["npm", "ci", "--ignore-scripts", "--no-audit", "--no-fund", "--os=linux", "--cpu=" + cpu],
                    ["tar", "-czf", dest, "-C", td, "node_modules"]):
            p = subprocess.run(cmd, cwd=td, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
            if p.returncode:
                raise RuntimeError("%s failed: %s" % (" ".join(cmd[:2]), p.stdout[-800:]))


def build_browser(cpu, dest):
    """REQ-1471: npm-install the chromium package for linux/<cpu> through the internal npm proxy and tar it (the job cannot reach the proxy)."""
    with tempfile.TemporaryDirectory() as td:
        env = dict(os.environ, **NPM_ENV)
        for cmd in (["npm", "init", "-y"], ["npm", "install", "--ignore-scripts", "--no-audit", "--no-fund", "--os=linux", "--cpu=" + cpu, CHROMIUM_PKG],
                    ["tar", "-czf", dest, "-C", td, "node_modules"]):
            p = subprocess.run(cmd, cwd=td, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
            if p.returncode:
                raise RuntimeError("%s failed: %s" % (" ".join(cmd[:2]), p.stdout[-800:]))


def ensure_browser(args, api, deps_dir, builder=build_browser):
    """REQ-1471: for a browser suite, upload (once per package version) browser-<cpu>.tgz parts into the node deps folder."""
    if not NODE_SUITES[args.suite].get("browser"):
        return
    for machine, cpu in NPM_CPU.items():
        target = "%s/%s" % (deps_dir, browser_name(machine))
        if api.exists(target + ".000"):
            continue
        with tempfile.TemporaryDirectory() as td:
            local = os.path.join(td, "b.tgz")
            builder(cpu, local)
            for part in split_parts(local):
                api.upload("%s.%s" % (target, part.rsplit(".", 1)[1]), part)


def split_parts(local, size=PART_BYTES):
    """The workspace import API refuses files over 50 MB: cut a tarball into numbered parts (the runner joins them)."""
    parts = []
    with open(local, "rb") as f:
        while True:
            chunk = f.read(size)
            if not chunk and parts:
                return parts
            part = "%s.%03d" % (local, len(parts))
            with open(part, "wb") as o:
                o.write(chunk)
            parts.append(part)
            if len(chunk) < size:
                return parts


def ensure_node_deps(args, api, base, reader=git_show, builder=build_node_modules):
    """REQ-1528: upload (once per lockfile) one node_modules tarball per package folder and architecture for a node suite; returns the
    workspace folder that holds them."""
    folders = NODE_SUITES[args.suite]["deps"]
    inputs = {f: {n: reader(args.repo, args.sha, "%s/%s" % (f, n)) for n in ("package.json", "package-lock.json")} for f in folders}
    key = hashlib.sha256(b"".join(inputs[f][n] for f in folders for n in sorted(inputs[f]))).hexdigest()[:16]
    deps_dir = "%s/node_deps/%s" % (base, key)
    api.mkdirs(deps_dir)
    for folder, files in inputs.items():
        for machine, cpu in NPM_CPU.items():
            target = "%s/%s" % (deps_dir, node_deps_name(folder, machine))
            if api.exists(target + ".000"):
                continue
            with tempfile.TemporaryDirectory() as td:
                local = os.path.join(td, "nm.tgz")
                builder(files, cpu, local)
                for part in split_parts(local):
                    api.upload("%s.%s" % (target, part.rsplit(".", 1)[1]), part)
    return deps_dir


def submit(args, api, archiver=archive, lister=tree_paths, node_deps=None):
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
    deps = (node_deps or ensure_node_deps)(args, api, base) if args.suite in NODE_SUITES else ""
    if deps:
        ensure_browser(args, api, deps)
    classic = {"node_type_id": args.classic_node_type, "spark_version": args.classic_spark_version} if args.classic_node_type else None
    payload = check_payload(build_payload(args.sha, args.suite, args.shard, args.files, nb, snapshot, args.timeout, classic, deps), bool(classic))
    return api.post("/api/2.2/jobs/runs/submit", payload)["run_id"]


def poll_state(api, run_id):
    """(finished, ok, state) for one run."""
    st = api.get("/api/2.2/jobs/runs/get?run_id=%s" % run_id)["state"]
    done = st.get("life_cycle_state") in ("TERMINATED", "SKIPPED", "INTERNAL_ERROR")
    return done, st.get("result_state") == "SUCCESS", st


def wait(api, run_id, poll=20):
    while True:
        done, ok, st = poll_state(api, run_id)
        if done:
            return ok, st
        time.sleep(poll)


def run_report(api, run_id):
    """Text of every task of a finished run: the task error (carries the pytest tail) or the notebook exit value."""
    out = []
    for t in api.get("/api/2.2/jobs/runs/get?run_id=%s" % run_id).get("tasks", []):
        o = api.get("/api/2.2/jobs/runs/get-output?run_id=%s" % t["run_id"])
        out.append("task %s %s\n%s" % (t["run_id"], t.get("state", {}).get("result_state"),
                                       o.get("error") or (o.get("notebook_output") or {}).get("result") or ""))
    return "\n".join(out)


def gate_profiles(text):
    """REQ-1474: the profile list of the gate; my-adp (or an empty list) is refused."""
    profiles = [p.strip() for p in (text or "").split(",") if p.strip()]
    bad = [p for p in profiles if p in BARRED_PROFILES]
    if bad or not profiles:
        raise ValueError("gate profiles %s refused: %s" % (",".join(profiles) or "(none)", "never " + ",".join(bad) if bad else "need at least one"))
    return profiles


def gate_jobs(suites, py_shards=GATE_PY_SHARDS):
    """[(suite, shard)]: py in py_shards shards, every other suite as one run."""
    unknown = [s for s in suites if s not in GATE_SUITES]
    if unknown or not suites:
        raise ValueError("gate suites must be from %s, got %s" % (",".join(GATE_SUITES), ",".join(suites) or "(none)"))
    return [(s, "%d/%d" % (i, py_shards if s == "py" else 1)) for s in suites for i in range(1, (py_shards if s == "py" else 1) + 1)]


def gate(sha, repo, profiles, suites, apis, no_wait=False, poll=20, out=print):
    """Submit every suite spread round-robin over `profiles` (apis: profile -> Cli), wait for all, print one line per suite.
    Returns 0 only when every run of every suite is TERMINATED SUCCESS."""
    jobs, runs = gate_jobs(suites), []
    for k, (suite, shard) in enumerate(jobs):
        prof = profiles[k % len(profiles)]
        args = parse_args(["--profile", prof, "--sha", sha, "--suite", suite, "--shard", shard, "--repo", repo])
        try:
            runs.append({"suite": suite, "profile": prof, "run_id": submit(args, apis[prof]), "res": None})
        except Exception as e:  # a refused submit is that suite's FAIL; the other suites still run
            runs.append({"suite": suite, "profile": prof, "run_id": None, "res": "submit failed: %s" % e})
    if no_wait:
        for r in runs:
            out("SUBMITTED %s run=%s profile=%s" % (r["suite"], r["run_id"], r["profile"]))
        return 0 if all(r["run_id"] for r in runs) else 1
    while any(r["res"] is None for r in runs):
        for r in runs:
            if r["res"] is None:
                done, ok, st = poll_state(apis[r["profile"]], r["run_id"])
                if done:
                    r["res"] = "SUCCESS" if ok else "%s %s" % (st.get("life_cycle_state"), st.get("result_state"))
        if any(r["res"] is None for r in runs):
            time.sleep(poll)
    rc = 0
    for suite in suites:
        mine = [r for r in runs if r["suite"] == suite]
        bad = [r for r in mine if r["res"] != "SUCCESS"]
        rc |= bool(bad)
        out("%s %s sha=%s runs=%s%s" % ("FAIL" if bad else "PASS", suite, sha[:8],
                                       " ".join("%s@%s" % (r["run_id"], r["profile"]) for r in mine),
                                       "".join(" [%s@%s: %s]" % (r["run_id"], r["profile"], r["res"]) for r in bad)))
    return 1 if rc else 0


def main_gate(argv, apis=None):
    ap = argparse.ArgumentParser(prog="serverless_ci.py gate", description="REQ-1474 per-merge gate on serverless")
    ap.add_argument("--sha", help="full commit to gate (default: HEAD of --repo)")
    ap.add_argument("--repo", default=".")
    ap.add_argument("--profiles", default=",".join(GATE_PROFILES))
    ap.add_argument("--suites", default=",".join(GATE_SUITES))
    ap.add_argument("--no-wait", action="store_true", help="print the submitted run ids and exit")
    a = ap.parse_args(argv)
    sha = a.sha or subprocess.run(["git", "-C", a.repo, "rev-parse", "HEAD"], stdout=subprocess.PIPE, text=True, check=True).stdout.strip()
    if not re.fullmatch(r"[0-9a-f]{40}", sha):
        ap.error("--sha must be a full 40-hex commit id")
    try:
        profiles = gate_profiles(a.profiles)
        gate_jobs([s for s in a.suites.split(",") if s])
    except ValueError as e:
        ap.error(str(e))
    apis = apis or {p: Cli(p) for p in profiles}
    return gate(sha, a.repo, profiles, [s for s in a.suites.split(",") if s], apis, a.no_wait)


def main(argv=None, api=None):
    if argv is None:
        argv = sys.argv[1:]
    if argv[:1] == ["gate"]:
        return main_gate(argv[1:], api)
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
