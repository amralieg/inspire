#!/usr/bin/env python3
"""Run a repo test suite as a Databricks serverless job (no cluster), pinned to one commit.

  serverless_ci.py --profile P --sha S --suite py|installer|scripts|backend|shell|frontend|appzip|livewalk [--shard i/n] [--files globs] [--no-wait]
  serverless_ci.py gate [--sha S] [--repo R] [--profiles my-aws,my-uae,my-gcp] [--suites py,scripts,backend,shell,frontend] [--no-wait]
    REQ-1474: the per-merge gate. Submits the four CLAUDE.md section 3 suites (py in 4 shards) spread over the profiles, waits,
    prints one PASS|FAIL line per suite with its run ids and profiles, exits 0 only when every suite is TERMINATED SUCCESS.

The repo is private and no token may reach a job, so the submitter uploads `git archive S` as one workspace file
(skipped when the SHA folder already exists) and the runner notebook copies it to a run-local folder.
"""
import argparse
import fcntl
import glob
import hashlib
import json
import os
import platform
import re
import shutil
import subprocess
import sys
import tarfile
import tempfile
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "live_walk"))
import dev_green_gate  # noqa: E402
from walk_teardown import Created, cancel_when_live, exit_on_sigterm  # noqa: E402  (REQ-1534: one cleanup registry for walks and CI)
from submit_walk import CLASSIC_MAX_WORKERS  # noqa: E402  (REQ-761-c27: one cap for the walk and the CI script)
from serverless_ci_runner import WHEEL_BUNDLE, node_version, BROWSERS_DIR, OFFICE_DIR, DEPS_DIRS, IMPORT_CAP, NODE_DIR, NODE_ONLY_SUITES, PIP_DEPS, balanced_shard, file_costs, plan_shards, progress_path, shard_timeout, shard_plan, suite_shard_count, SUITE_SHARD_CAP_S, NODE_FILE_S, pick_deps, split_parts, SUITES, PY_SUITES, TAIL_LINES, TEST_TIMEOUT, preflight, select_paths, DURATIONS_PATH, drop_mentioning, drop_unimportable, dropped_error, import_probe, init_git, GIT_SHIP, parse_shard, run, shard_files, summarize  # noqa: E402,F401

RUNNER_FILE = os.path.join(HERE, "serverless_ci_runner.py")
BASE_DIR = "inspire_ci"
ENV_VERSION = "3"
GATE_SUITES = ("py", "scripts", "backend", "shell", "frontend")
GATE_PROFILES = ("my-uae", "my-aws", "my-gcp")
GATE_PY_SHARDS = 4
BARRED_PROFILES = ("my-adp",)  # Governor 18: the gate never loads my-adp
CLUSTER_KEYS = ("new_cluster", "existing_cluster_id", "job_cluster_key", "job_clusters")


# D-GATES: the full Python suite measured 72 min on serverless; a 40-50 min budget killed it at 41% (exit 143). One budget per suite.
DEFAULT_TIMEOUT_S = 3000
SUITE_TIMEOUT_S = {"py": 5400, "shell": 3934}  # D-G50-3 (4): shell is 2x its p95; the backend, frontend and installer samples were subset runs (58 s p95) and a full backend ran past 1269 s, so those keep the 3000 s default until a full run is measured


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
    ap.add_argument("--wheel-bundle", action="store_true", help="REQ-1480: py and installer suites; ship every pip dependency as a wheel beside the snapshot (the run needs no package repository)")
    ap.add_argument("--collect-only", action="store_true", help="REQ-C65-003: py suite: pytest --collect-only, report the node-id count and hash")
    ap.add_argument("--node-deps", action="store_true", help="REQ-1568: build node, the suite's packages and browsers here, upload them in parts under the import cap")
    ap.add_argument("--deps-cache", default=DEPS_CACHE_DEFAULT, help="CI-DEPS-CACHE: directory holding built node deps bundles keyed by lockfile bytes")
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


def build_payload(sha, suite, shard, files, notebook_path, snapshot_path, timeout=DEFAULT_TIMEOUT_S, classic=None, deps="", wheels=False, collect=False):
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
            "base_parameters": {"sha": sha, "suite": suite, "shard": shard, "files": files, "snapshot": snapshot_path, "deps": deps},
        },
    }
    if collect:
        task["notebook_task"]["base_parameters"]["collect"] = "1"
    payload = {"run_name": "inspire-ci %s %d/%d %s" % (suite, i, n, sha[:8]), "timeout_seconds": timeout, "tasks": [task]}
    if classic:
        task["new_cluster"] = {"spark_version": classic["spark_version"], "node_type_id": classic["node_type_id"],
                               "autoscale": {"min_workers": 1, "max_workers": CLASSIC_MAX_WORKERS}}
        task["libraries"] = [] if wheels or suite not in PY_SUITES else [{"pypi": {"package": d}} for d in PIP_DEPS]
    else:
        task["environment_key"] = "ci"
        task["disable_auto_optimization"] = True
        payload["environments"] = [{"environment_key": "ci", "spec": {"environment_version": ENV_VERSION, "dependencies": [] if wheels or suite not in PY_SUITES else list(PIP_DEPS)}}]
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
        if task.get("disable_auto_optimization") is not True:
            raise ValueError("serverless payload must set disable_auto_optimization, or a failed suite reruns and ends TIMEDOUT")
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

    def read(self, path):
        return self._run(["workspace", "export", path, "--format", "AUTO"], check=False).stdout


def git_ship(top, sha, out_dir):
    """REQ-RC-CI: the commit graph (no trees or blobs) and tag refs, so rc_status can check proofs inside the snapshot."""
    shown = subprocess.run(["git", "-C", top, "show-ref", "--tags", "-d"], check=True, capture_output=True, text=True).stdout.splitlines()
    tags = {}
    for ln in shown:
        h, ref = ln.split()
        tags[ref[:-3] if ref.endswith("^{}") else ref] = h
    revs = subprocess.run(["git", "-C", top, "rev-list", sha] + sorted(set(tags.values())), check=True, capture_output=True, text=True).stdout
    with open(os.path.join(out_dir, "commits.pack"), "wb") as f:
        subprocess.run(["git", "-C", top, "pack-objects", "-q", "--stdout"], input=revs.encode(), stdout=f, check=True)
    with open(os.path.join(out_dir, "refs"), "w") as f:
        f.write("HEAD %s\n" % sha + "".join("%s %s\n" % (r, h) for r, h in sorted(tags.items())))


def archive(repo, sha, dest):
    # git archive from a subdirectory emits only that subtree: always archive from the checkout's top level.
    top = subprocess.run(["git", "-C", repo, "rev-parse", "--show-toplevel"], check=True, capture_output=True, text=True).stdout.strip()
    with tempfile.TemporaryDirectory() as td, open(dest, "wb") as out:
        git_ship(top, sha, td)
        extra = [x for n in ("commits.pack", "refs") for x in ("--prefix=%s/" % GIT_SHIP, "--add-file=%s" % os.path.join(td, n))]
        a = subprocess.Popen(["git", "-C", top, "archive"] + extra + ["--prefix=", sha], stdout=subprocess.PIPE)
        g = subprocess.Popen(["gzip"], stdin=a.stdout, stdout=out)
        a.stdout.close()
        if g.wait() or a.wait():
            raise RuntimeError("git archive %s failed" % sha)


def tree_paths(repo, sha):
    """Every file path of the commit, from git, before any run is created (REQ-1471)."""
    p = subprocess.run(["git", "-C", repo, "ls-tree", "-r", "--name-only", sha], stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    return None if p.returncode else p.stdout.splitlines()  # None: git cannot read the commit; the archive step then fails before any run


DEPS_FORMAT = 9
ALWAYS_NODE_DEPS = ("livewalk",) + NODE_ONLY_SUITES
NODE_TARGET = {"x86_64": ("node-linux-x64", "x64", "amd64"), "aarch64": ("node-linux-arm64", "arm64", "arm64")}


def node_target(machine):
    if machine not in NODE_TARGET:
        raise ValueError("no node build for machine %r" % (machine,))
    return NODE_TARGET[machine]


def _git_show(repo, sha, path):
    p = subprocess.run(["git", "-C", repo, "show", "%s:%s" % (sha, path)], stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    return p.stdout if p.returncode == 0 else None


def deps_key(repo, sha, suite, machine):
    h = hashlib.sha256(("%s|%s|%s|%s|%s" % (DEPS_FORMAT, suite, node_version(),
                                         platform.system(), machine)).encode())
    for d in DEPS_DIRS.get(suite, ()):
        for f in ("package.json", "package-lock.json"):
            h.update(b"\0" + (_git_show(repo, sha, "%s/%s" % (d, f)) or b""))
    return h.hexdigest()[:24]


GLIBC_LIBS = ("linux-vdso", "ld-linux", "libc.so", "libm.so", "libdl.so", "libpthread.so", "librt.so", "libresolv.so")


CHROME_DEB_SEEDS = ("libatk1.0-0t64", "libatk-bridge2.0-0t64", "libatspi2.0-0t64", "libcups2t64", "libxkbcommon0", "libxcomposite1", "libxdamage1", "libxfixes3", "libxrandr2",
                    "libgbm1", "libpango-1.0-0", "libcairo2", "libasound2t64", "libdrm2", "libnss3", "libnspr4", "libx11-6", "libxcb1", "libxext6", "libdbus-1-3", "libglib2.0-0t64", "libudev1", "zlib1g")
DEB_SKIP = ("libc6", "libgcc-s1", "libstdc++6", "gcc-14-base", "gcc-13-base", "debconf", "dpkg", "perl-base")
UBUNTU_MIRROR = {"amd64": "http://archive.ubuntu.com/ubuntu", "arm64": "http://ports.ubuntu.com/ubuntu-ports"}
DEB_SUITES = ("noble", "noble-updates")
BROWSER_EXES = ("chrome", "headless_shell")
OFFICE_DEB_SEEDS = ("libreoffice-writer", "poppler-utils")
OFFICE_SUITES = ("frontend",)


def deb_index(arch, opener=None):
    import gzip
    import urllib.request
    opener = opener or (lambda u: urllib.request.urlopen(u, timeout=120).read())
    index = {}
    for suite in DEB_SUITES:
        for comp in ("main", "universe"):
            for stanza in gzip.decompress(opener("%s/dists/%s/%s/binary-%s/Packages.gz" % (UBUNTU_MIRROR[arch], suite, comp, arch))).decode().split("\n\n"):
                f = dict(re.findall(r"^([A-Za-z-]+): (.*)$", stanza, re.M))
                if "Package" in f and "Filename" in f:
                    index[f["Package"]] = f
    return index


def fetch_deb_libs(dest, arch, opener=None, index=None, seeds=CHROME_DEB_SEEDS):
    import urllib.request
    opener = opener or (lambda u: urllib.request.urlopen(u, timeout=300).read())
    index = index or deb_index(arch)
    seen, queue = set(), list(seeds)
    while queue:
        name = queue.pop()
        if name in seen or name in DEB_SKIP or name not in index:
            continue
        seen.add(name)
        deb = os.path.join(dest, name + ".deb")
        with open(deb, "wb") as out:
            out.write(opener("%s/%s" % (UBUNTU_MIRROR[arch], index[name]["Filename"])))
        subprocess.run(["dpkg-deb", "-x", deb, dest], check=True)
        os.remove(deb)
        for dep in re.split(r"\s*,\s*", index[name].get("Depends", "")):
            m = re.match(r"([a-z0-9][a-z0-9+.-]*)", dep.split("|")[0].strip())
            if m:
                queue.append(m.group(1))


def needed_libs(path):
    return re.findall(r"\(NEEDED\)\s+Shared library: \[([^\]]+)\]", subprocess.run(["readelf", "-d", path], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True).stdout)


def bundle_browser_libs(browsers, arch, fetch=fetch_deb_libs):
    if not os.path.isdir(browsers):
        return
    libdir = os.path.join(browsers, "lib")
    os.makedirs(libdir, exist_ok=True)
    with tempfile.TemporaryDirectory() as pool_dir:
        fetch(pool_dir, arch)
        pool = {}
        for root, _, names in os.walk(pool_dir):
            for n in names:
                if ".so" in n and os.path.isfile(os.path.join(root, n)):
                    pool.setdefault(n, os.path.join(root, n))
        queue = [e for e in glob.glob(os.path.join(browsers, "*", "*", "*")) if os.path.basename(e).startswith(BROWSER_EXES) and os.access(e, os.X_OK) and not os.path.isdir(e)]
        while queue:
            for lib in needed_libs(queue.pop()):
                dst = os.path.join(libdir, lib)
                if lib.startswith(GLIBC_LIBS) or lib not in pool or os.path.exists(dst):
                    continue
                shutil.copy(os.path.realpath(pool[lib]), dst)
                queue.append(dst)


def bundle_office(dest, arch, fetch=fetch_deb_libs):
    os.makedirs(dest, exist_ok=True)
    fetch(dest, arch, seeds=OFFICE_DEB_SEEDS)
    relocate_office(dest)


def relocate_office(dest):
    for root, dirs, files in os.walk(dest):
        for n in dirs + files:
            link = os.path.join(root, n)
            if os.path.islink(link) and os.readlink(link).startswith("/"):
                target = os.readlink(link)
                os.unlink(link)
                os.symlink(os.path.relpath(dest + target, root), link)
    program = os.path.join(dest, "usr", "lib", "libreoffice", "program")
    for rc in glob.glob(os.path.join(program, "*rc")):
        with open(rc) as f:
            text = f.read()
        with open(rc, "w") as f:
            f.write(text.replace("file:///usr/lib/libreoffice", "${ORIGIN}/..").replace("file:///etc/libreoffice", "${ORIGIN}/../../../../etc/libreoffice"))
    shipped = os.path.join(dest, "usr", "lib", "libreoffice", "share", ".registry")
    if os.path.isdir(shipped):
        shutil.copytree(shipped, os.path.join(dest, "etc", "libreoffice", "registry"), dirs_exist_ok=True)


def build_deps(repo, sha, suite, dest, machine):
    target = node_target(machine)
    with tempfile.TemporaryDirectory() as td, tempfile.TemporaryDirectory() as td_node:
        for d in DEPS_DIRS.get(suite, ()):
            os.makedirs(os.path.join(td, d))
            for f in ("package.json", "package-lock.json"):
                body = _git_show(repo, sha, "%s/%s" % (d, f))
                if body is not None:
                    with open(os.path.join(td, d, f), "wb") as out:
                        out.write(body)
            subprocess.run(["npm", "ci", "--no-audit", "--no-fund", "--os=linux", "--cpu=" + target[1]], cwd=os.path.join(td, d), check=True)
            if os.path.isdir(os.path.join(td, d, "node_modules", "playwright")):
                env = dict(os.environ, PLAYWRIGHT_BROWSERS_PATH=os.path.join(td, BROWSERS_DIR), PLAYWRIGHT_HOST_PLATFORM_OVERRIDE="ubuntu24.04-" + target[1])
                subprocess.run(["npx", "playwright", "install", "--only-shell", "chromium"], cwd=os.path.join(td, d), env=env, check=True)
        bundle_browser_libs(os.path.join(td, BROWSERS_DIR), target[2])
        if suite in OFFICE_SUITES:
            bundle_office(os.path.join(td, OFFICE_DIR), target[2])
        prefix = os.path.dirname(os.path.dirname(os.path.realpath(shutil.which("node"))))
        pkg = target[0]
        ver = subprocess.run(["node", "--version"], stdout=subprocess.PIPE, text=True, check=True).stdout.strip().lstrip("v")
        subprocess.run(["npm", "pack", "%s@%s" % (pkg, ver), "--silent"], cwd=td_node, check=True)
        with tarfile.open(os.path.join(td_node, "%s-%s.tgz" % (pkg, ver))) as nt:
            nt.extract("package/bin/node", td_node)
        with tarfile.open(dest, "w:gz") as tf:
            for name in ("bin", "lib"):
                tf.add(os.path.join(prefix, name), arcname="%s/%s" % (NODE_DIR, name), filter=lambda i: None if i.name == NODE_DIR + "/bin/node" else i)
            tf.add(os.path.join(td_node, "package", "bin", "node"), arcname="%s/bin/node" % NODE_DIR)
            for name in sorted(os.listdir(td)):
                tf.add(os.path.join(td, name), arcname=name)


DEPS_CACHE_DEFAULT = os.path.join("~", ".cache", "inspire-ci-deps")
DEPS_CACHE_KEEP = 6
DEPS_CACHE_MAX_BYTES = 4 * 1024 ** 3
CACHED_BUNDLE = re.compile(r"deps-[0-9a-f]{24}\.tgz")


def prune_deps_cache(cache_dir, keep=DEPS_CACHE_KEEP, max_bytes=DEPS_CACHE_MAX_BYTES):
    mine = [os.path.join(cache_dir, n) for n in os.listdir(cache_dir) if CACHED_BUNDLE.fullmatch(n)]
    newest_first = sorted(mine, key=lambda f: os.path.getmtime(f), reverse=True)
    kept, total = [], 0
    for f in newest_first:
        size = os.path.getsize(f)
        if kept and (len(kept) >= keep or total + size > max_bytes):
            try:
                fd = os.open(f, os.O_RDONLY)
            except OSError:
                continue
            try:
                fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
                os.unlink(f)
            except OSError:
                pass
            finally:
                os.close(fd)
        else:
            kept.append(f)
            total += size


def cached_deps_bundle(repo, sha, suite, dest, machine, cache_dir=DEPS_CACHE_DEFAULT, builder=None):
    cache_dir = os.path.expanduser(cache_dir)
    os.makedirs(cache_dir, exist_ok=True)
    cached = os.path.join(cache_dir, "deps-%s.tgz" % deps_key(repo, sha, suite, machine))
    if os.path.exists(cached):
        os.utime(cached)
    else:
        fd, tmp = tempfile.mkstemp(dir=cache_dir, prefix=".build-", suffix=".tmp")
        os.close(fd)
        try:
            (builder or build_deps)(repo, sha, suite, tmp, machine)
            os.replace(tmp, cached)
        finally:
            if os.path.exists(tmp):
                os.unlink(tmp)
        prune_deps_cache(cache_dir)
    with open(cached, "rb") as src:
        fcntl.flock(src, fcntl.LOCK_SH)
        with open(dest, "wb") as out:
            shutil.copyfileobj(src, out)


def build_wheel_bundle(dest, run=subprocess.run):
    with tempfile.TemporaryDirectory() as td:
        for machine in NODE_TARGET:
            run([sys.executable, "-m", "pip", "download", "-q", "-d", td, "--only-binary=:all:", "--implementation", "cp", "--python-version", "3.12",
                 "--platform", "manylinux2014_" + machine, "--platform", "manylinux_2_28_" + machine] + list(PIP_DEPS), check=True)
        run(["tar", "-czf", dest, "-C", td, "."], check=True)


def upload_deps(api, base, repo, sha, suite, machine, builder=build_deps):
    remote = "%s/deps/%s" % (base, deps_key(repo, sha, suite, machine))
    manifest_path = remote + "/manifest.json"
    if api.exists(manifest_path):
        return manifest_path
    return upload_parts(api, remote, lambda bundle: builder(repo, sha, suite, bundle, machine))


def upload_parts(api, remote, build):
    manifest_path = remote + "/manifest.json"
    api.mkdirs(remote)
    with tempfile.TemporaryDirectory() as td:
        bundle, parts = os.path.join(td, "bundle.tgz"), os.path.join(td, "parts")
        os.makedirs(parts)
        build(bundle)
        manifest = split_parts(bundle, parts)
        for p in manifest["parts"]:
            local = os.path.join(parts, p["name"])
            if os.path.getsize(local) > IMPORT_CAP:
                raise ValueError("part %s is over the %d byte import cap" % (p["name"], IMPORT_CAP))
            api.upload("%s/%s" % (remote, p["name"]), local)
        local = os.path.join(td, "manifest.json")
        with open(local, "w") as f:
            json.dump(manifest, f)
        api.upload(manifest_path, local)
    return manifest_path


def cancel_run(api):
    """Deleter for a submitted run (walk_teardown.cancel_when_live): an ended run is left alone, a live or unknown one is cancelled."""
    return cancel_when_live(lambda run_id: poll_state(api, run_id)[0], lambda run_id: api.post("/api/2.2/jobs/runs/cancel", {"run_id": run_id}))


def submit(args, api, archiver=archive, lister=tree_paths, created=None, deps_builder=None, wheeler=build_wheel_bundle):
    node_deps = (getattr(args, "node_deps", False) or args.suite in ALWAYS_NODE_DEPS) and (args.suite in DEPS_DIRS or args.suite in NODE_ONLY_SUITES)
    paths = lister(args.repo, args.sha)
    preflight(args.suite, args.shard, paths, args.files, node_deps)
    if args.suite in NODE_FILE_S:
        mine, durations, n = select_paths(paths, args.suite, args.files), repo_durations(args.repo, args.sha), parse_shard(args.shard)[1]
        need = suite_shard_count(args.suite, mine, durations)
        if n < need:
            raise ValueError("REFUSED suite %s needs %d shards to fit %ds each, got %s: pass --shard i/%d or use the gate" % (args.suite, need, SUITE_SHARD_CAP_S[args.suite], args.shard, need))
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
    cache_dir = getattr(args, "deps_cache", None) or DEPS_CACHE_DEFAULT
    deps_builder = deps_builder or (lambda repo, sha, suite, dest, machine: cached_deps_bundle(repo, sha, suite, dest, machine, cache_dir))
    deps = ",".join("%s=%s" % (m, upload_deps(api, base, args.repo, args.sha, args.suite, m, deps_builder)) for m in NODE_TARGET) if node_deps else ""
    wheels = bool(getattr(args, "wheel_bundle", False)) and args.suite in PY_SUITES
    wheel_dir = snap_dir + "/" + WHEEL_BUNDLE
    if wheels and not api.exists(wheel_dir + "/manifest.json"):
        upload_parts(api, wheel_dir, wheeler)
    api.import_notebook(nb, RUNNER_FILE)
    classic = {"node_type_id": args.classic_node_type, "spark_version": args.classic_spark_version} if args.classic_node_type else None
    timeout = args.timeout
    if args.suite in NODE_FILE_S and n > 1:
        timeout = min(timeout, shard_timeout(shard_plan(args.suite, mine, *parse_shard(args.shard), durations)[1], args.suite))
    payload = check_payload(build_payload(args.sha, args.suite, args.shard, args.files, nb, snapshot, timeout, classic, deps, wheels, getattr(args, "collect_only", False)), bool(classic))
    run_id = api.post("/api/2.2/jobs/runs/submit", payload)["run_id"]
    if created is not None:
        created.track("run", run_id, cancel_run(api))
    return run_id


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
        state = t.get("state", {}).get("result_state")
        out.append("task %s %s\n%s%s" % (t["run_id"], state, o.get("error") or (o.get("notebook_output") or {}).get("result") or "",
                                         "\n" + hung_files(api, t) if state == "TIMEDOUT" else ""))
    return "\n".join(out)


def hung_files(api, task):
    p = (task.get("notebook_task") or {}).get("base_parameters") or {}
    try:
        path = progress_path(p.get("snapshot", ""), p.get("sha", ""), p.get("suite", ""), *parse_shard(p.get("shard", "1/1")))
    except ValueError:
        path = None
    head = (api.read(path) if path else "").split("\n", 1)[0]
    live = head.split(" LIVE ", 1)[1].strip() if " LIVE " in head else ""
    return "HUNG at the job timeout: %s" % (live if live and live != "none" else "no live test file in the progress log")


def verdict(report, cap=3):
    """The pytest verdict inside a failed run's output: the failed test ids, else the runner's own failure line."""
    text = re.sub(r"\x1b\[[0-9;]*m|<[^>]+>", "", report or "")
    failed = re.findall(r"^FAILED (\S+)", text, re.M)
    if failed:
        return "%d failed: %s%s" % (len(failed), ", ".join(failed[:cap]), " +%d more" % (len(failed) - cap) if len(failed) > cap else "")
    m = re.search(r"suite \S+ shard \S+ (?:failed|exited)[^\n]{0,600}|HUNG at the job timeout: [^\n]*", text)
    return m.group(0) if m else "no test verdict in the run output"


def gate_profiles(text):
    """REQ-1474: the profile list of the gate; my-adp (or an empty list) is refused."""
    profiles = [p.strip() for p in (text or "").split(",") if p.strip()]
    bad = [p for p in profiles if p in BARRED_PROFILES]
    if bad or not profiles:
        raise ValueError("gate profiles %s refused: %s" % (",".join(profiles) or "(none)", "never " + ",".join(bad) if bad else "need at least one"))
    return profiles


def py_shard_count(repo, sha, lister=tree_paths, shower=_git_show):
    """REQ-1610: how many py sub-shards keep every one at or under SHARD_CAP_S, balanced by the durations recorded at the commit (file count when none)."""
    try:
        raw = shower(repo, sha, DURATIONS_PATH)
        durations = {k: float(v) for k, v in json.loads(raw).items()} if raw else {}
        return max(1, len(plan_shards(select_paths(lister(repo, sha), "py", ""), durations)))
    except (ValueError, TypeError, AttributeError, subprocess.SubprocessError, OSError):
        return GATE_PY_SHARDS


def gate_jobs(suites, py_shards=GATE_PY_SHARDS, counts=None):
    """[(suite, shard)]: py in py_shards shards, a suite named in counts in that many, every other suite as one run."""
    unknown = [s for s in suites if s not in GATE_SUITES]
    if unknown or not suites:
        raise ValueError("gate suites must be from %s, got %s" % (",".join(GATE_SUITES), ",".join(suites) or "(none)"))
    n_of = dict(counts or {}, py=py_shards)
    return [(s, "%d/%d" % (i, n_of.get(s, 1))) for s in suites for i in range(1, n_of.get(s, 1) + 1)]


def repo_durations(repo, sha, shower=_git_show):
    raw = shower(repo, sha, DURATIONS_PATH)
    return {k: float(v) for k, v in json.loads(raw).items()} if raw else {}


def node_shard_counts(repo, sha, suites, lister=tree_paths, shower=_git_show):
    try:
        durations = repo_durations(repo, sha, shower)
        paths = lister(repo, sha)
        return {s: suite_shard_count(s, select_paths(paths, s, ""), durations) for s in suites if s in NODE_FILE_S}
    except (ValueError, TypeError, AttributeError, subprocess.SubprocessError, OSError):
        return {}


def r_verdict(apis, r):
    if not r["run_id"]:
        return "not submitted"
    try:
        return verdict(run_report(apis[r["profile"]], r["run_id"]))
    except Exception as e:
        return "output unreadable: %s" % e


def progress(msg):
    print(msg, file=sys.stderr, flush=True)


def gate(sha, repo, profiles, suites, apis, no_wait=False, poll=20, out=print, node_deps=False, wheel_bundle=False, results=None, deps_cache=DEPS_CACHE_DEFAULT):
    """Submit every suite spread round-robin over `profiles` (apis: profile -> Cli), wait for all, print one line per suite.
    Returns 0 only when every run of every suite is TERMINATED SUCCESS."""
    with Created(lambda m: print(m, file=sys.stderr)) as created:
        return _gate(sha, repo, profiles, suites, apis, no_wait, poll, out, created, node_deps, wheel_bundle, results, deps_cache)


def _gate(sha, repo, profiles, suites, apis, no_wait, poll, out, created, node_deps=False, wheel_bundle=False, results=None, deps_cache=DEPS_CACHE_DEFAULT):
    jobs, runs = gate_jobs(suites, py_shard_count(repo, sha) if "py" in suites else GATE_PY_SHARDS, node_shard_counts(repo, sha, suites)), []
    for k, (suite, shard) in enumerate(jobs):
        prof = profiles[k % len(profiles)]
        args = parse_args(["--profile", prof, "--sha", sha, "--suite", suite, "--shard", shard, "--repo", repo] + (["--node-deps"] if node_deps else []) + (["--wheel-bundle"] if wheel_bundle else []) + ["--deps-cache", deps_cache])
        try:
            runs.append({"suite": suite, "profile": prof, "run_id": submit(args, apis[prof]), "res": None})
        except Exception as e:  # a refused submit is that suite's FAIL; the other suites still run
            runs.append({"suite": suite, "profile": prof, "run_id": None, "res": "submit failed: %s" % e})
        except BaseException:
            for r in runs:
                if r["run_id"]:
                    out("KEPT %s run=%s profile=%s" % (r["suite"], r["run_id"], r["profile"]))
            raise
        r = runs[-1]
        (out if no_wait else progress)("SUBMITTED %s run=%s profile=%s shard=%s%s" % (suite, r["run_id"], prof, shard, "" if r["run_id"] else " error=" + r["res"]))
    for r in runs:
        if r["run_id"]:
            created.track("run", r["run_id"], cancel_run(apis[r["profile"]]))
    if no_wait:
        created.items.clear()  # --no-wait hands the runs to the caller on purpose
        return 0 if all(r["run_id"] for r in runs) else 1
    while any(r["res"] is None for r in runs):
        for r in runs:
            if r["res"] is None:
                done, ok, st = poll_state(apis[r["profile"]], r["run_id"])
                if done:
                    r["res"] = "SUCCESS" if ok else "%s %s" % (st.get("life_cycle_state"), st.get("result_state"))
        if any(r["res"] is None for r in runs):
            time.sleep(poll)
    rc, codes = 0, {}
    for suite in suites:
        mine = [r for r in runs if r["suite"] == suite]
        bad = [r for r in mine if r["res"] != "SUCCESS"]
        rc |= bool(bad)
        codes[suite] = int(bool(bad))
        out("%s %s sha=%s shards=%d/%d runs=%s%s" % ("FAIL" if bad else "PASS", suite, sha[:8], len(mine) - len(bad), len(mine),
                                       " ".join("%s@%s" % (r["run_id"], r["profile"]) for r in mine),
                                       "".join(" [%s@%s: %s | %s]" % (r["run_id"], r["profile"], r["res"], r_verdict(apis, r)) for r in bad)))
    if results:
        dev_green_gate.write_results(results, sha, codes, {s: [str(r["run_id"]) for r in runs if r["suite"] == s and r["run_id"]] for s in suites})
    return 1 if rc else 0


def main_gate(argv, apis=None):
    ap = argparse.ArgumentParser(prog="serverless_ci.py gate", description="REQ-1474 per-merge gate on serverless")
    ap.add_argument("--sha", help="full commit to gate (default: HEAD of --repo)")
    ap.add_argument("--repo", default=".")
    ap.add_argument("--profiles", default=",".join(GATE_PROFILES))
    ap.add_argument("--suites", default=",".join(GATE_SUITES))
    ap.add_argument("--no-wait", action="store_true", help="print the submitted run ids and exit")
    ap.add_argument("--node-deps", action="store_true", help="REQ-1568: ship node, packages and browsers to backend, shell, frontend and appzip in parts")
    ap.add_argument("--wheel-bundle", action="store_true", help="REQ-1480: ship every pip dependency as a wheel for the py suite (no package repository at run time)")
    ap.add_argument("--pip-from-repository", action="store_true", help="REQ-1480: let the py suites install from the workspace package repository (the gate ships wheels by default)")
    ap.add_argument("--deps-cache", default=DEPS_CACHE_DEFAULT, help="CI-DEPS-CACHE: directory holding built node deps bundles keyed by lockfile bytes")
    ap.add_argument("--results", help="where to write the SHA-bound suite results the premerge gate reads (default: dev_green_results.json in the repo's git dir)")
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
    return gate(sha, a.repo, profiles, [s for s in a.suites.split(",") if s], apis, a.no_wait, node_deps=a.node_deps, wheel_bundle=a.wheel_bundle or not a.pip_from_repository, deps_cache=a.deps_cache, results=None if a.no_wait else (a.results or dev_green_gate.default_path(a.repo)))


def main(argv=None, api=None):
    if argv is None:
        argv = sys.argv[1:]
    if argv[:1] == ["gate"]:
        return main_gate(argv[1:], api)
    args = parse_args(argv)
    api = api or Cli(args.profile)
    with Created(lambda m: print(m, file=sys.stderr)) as created:
        try:
            run_id = submit(args, api, created=created)
        except ValueError as e:
            print("NOT SUBMITTED: %s" % e, file=sys.stderr)
            return 2
        print("run_id=%s profile=%s suite=%s shard=%s sha=%s" % (run_id, args.profile, args.suite, args.shard, args.sha))
        if args.no_wait:
            created.items.clear()  # --no-wait hands the run to the caller on purpose
            return 0
        ok, st = wait(api, run_id)
        print("RESULT %s %s" % ("PASS" if ok else "FAIL", json.dumps(st)))
        print(run_report(api, run_id))
        return 0 if ok else 1


if __name__ == "__main__":
    exit_on_sigterm()
    sys.exit(main())
