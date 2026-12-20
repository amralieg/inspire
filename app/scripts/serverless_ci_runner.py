# Databricks notebook source
# Runner notebook for serverless_ci.py: copies the SHA-pinned snapshot to a run-local folder, runs one suite
# (or one shard of it) with the command from repo CLAUDE.md section 3, prints the counts, fails the run on failure.
# No token or secret is read or passed: the snapshot is a workspace file uploaded by the submitter.
import fnmatch
import glob
import os
import platform
import re
import shutil
import signal
import subprocess
import sys
import tarfile
import stat
import tempfile
import urllib.request
import xml.etree.ElementTree as ET

SUITES = ("py", "installer", "backend", "shell", "frontend")
# pytest collects test_*.py and *_test.py; the node suites collect *.test.js / *.test.mjs
SUITE_ROOT = {
    "py": ("app/agent/tests", ("test_*.py", "*_test.py")),
    "installer": ("app/installer/test", ("test_*.py", "*_test.py")),
    "backend": ("app/backend/test", ("*.test.js",)),
    "shell": ("app/agent/agent/app_shell/web/test", ("*.test.mjs",)),
    "frontend": ("app/frontend/test/ui", ("*.test.mjs",)),
}
PIP_DEPS = ["pytest", "pytest-timeout", "httpx", "fastapi", "sqlglot==30.11.0", "duckdb", "python-pptx", "openpyxl", "plotly",
            "psycopg[binary]==3.3.6", "jsonschema==4.26.0",
            "databricks-sdk==0.112.0", "matplotlib==3.10.9"]


def drop_mentioning(root, files, module):
    """Split files into (kept, dropped): dropped are the test files that import the module (REQ-1475: a string that only names it, such as a
    requirements line, does not make a file unimportable)."""
    dropped = []
    uses = re.compile(r"^\s*(?:import|from)\s+" + re.escape(module) + r"\b|importorskip\(\s*[\"']" + re.escape(module), re.M)
    for f in files:
        try:
            with open(os.path.join(root, f), errors="replace") as fh:
                if uses.search(fh.read()):
                    dropped.append(f)
        except OSError:
            pass
    return [f for f in files if f not in dropped], dropped


def import_probe(root, module, python=None):
    """REQ-1475: import the module in a child process; returns (rc, stderr+stdout, signal name or ""). rc<0 is death by that signal."""
    code, out = run([python or sys.executable, "-X", "faulthandler", "-c", "import " + module], root)
    sig = signal.Signals(-code).name if code < 0 else ""
    return code, out, sig


def drop_unimportable(root, files, module, python=None):
    """REQ-1460: a native import that aborts the interpreter (psycopg[binary] on the serverless image, rc=-6) kills the whole shard.
    Probe the import in a child process; when it fails, drop the test files that mention the module. Returns (kept, dropped)."""
    code, _, _ = import_probe(root, module, python)
    if code == 0:
        return list(files), []
    return drop_mentioning(root, files, module)


def dropped_error(dropped, module, detail, named):
    """REQ-1475: a dropped file is a missing test, so the run must end red. Returns the error text, or None when nothing was dropped.
    named=True when the caller picked the files with --files: then the run must not start at all."""
    if not dropped:
        return None
    detail = detail.strip()
    if len(detail) > 1500:  # keep the leading rc/signal line: a long faulthandler dump must not push the signal name out of the text
        detail = detail[:300] + "\n...\n" + detail[-1200:]
    return ("%s: %d test file(s) dropped because %s does not import on this image: %s\nimport error: %s"
            % ("REQUIRED files dropped" if named else "run is incomplete", len(dropped), module, ", ".join(dropped), detail or "(none)"))


NPM_REGISTRY = "https://npm-proxy.cloud.databricks.com"  # fallback outside serverless; there the npm registry is the pip package proxy's /npm/v1/ (runs 1116422969554363)
NODE_VERSION, NPM_VERSION = "24.24.0", "12.2.3"
NODE_BUILDS = {"aarch64": "linux-arm64", "arm64": "linux-arm64", "x86_64": "linux-x64", "amd64": "linux-x64"}


def node_build(machine):
    """REQ-1471: the serverless image is aarch64 but ships an x86 /usr/local/bin/node (Exec format error). Returns (npm package, tarball
    platform) of the node build that matches platform.machine()."""
    plat = NODE_BUILDS.get((machine or "").lower())
    if not plat:
        raise ValueError("no node build for machine %r (known: %s)" % (machine, ", ".join(sorted(NODE_BUILDS))))
    return "node-" + plat, plat


def npm_registry(pip_index_url):
    """REQ-1471: serverless reaches npm only through the same package proxy as pip (index http://host:port/pypi/v1/simple): its npm registry is
    http://host:port/npm/v1. Without a pip index (a laptop) the internal npm proxy is used."""
    m = re.match(r"(https?://)(?:[^/@\s]*@)?([^/\s]+)/", (pip_index_url or "").strip())
    return "%s%s/npm/v1" % (m.group(1), m.group(2)) if m else NPM_REGISTRY


def current_npm_registry():
    code, out = run([sys.executable, "-m", "pip", "config", "get", "global.index-url"], "/")
    return npm_registry(out if not code else "")


def point_lockfile_at_registry(lock_path, registry):
    """REQ-1471: npm rewrites a lockfile's registry.npmjs.org URLs to the proxy host but drops its /npm/v1 path (404 on serverless), so
    rewrite the resolved URLs of the run-local snapshot copy to the registry itself. Returns the number of URLs rewritten."""
    with open(lock_path, encoding="utf-8") as f:
        text = f.read()
    new, n = re.subn(r"https://registry\.npmjs\.org/", registry.rstrip("/") + "/", text)
    if n:
        with open(lock_path, "w", encoding="utf-8") as f:
            f.write(new)
    return n


def npm_tarball_url(package, version, registry=NPM_REGISTRY):
    return "%s/%s/-/%s-%s.tgz" % (registry, package, package, version)


def download_diagnostics(url):
    return "machine=%s which node=%s npm=%s" % (platform.machine(), shutil.which("node"), shutil.which("npm"))


def fetch_tarball(url, dest_dir):
    """Download an npm tarball and extract it; returns the extracted `package` folder."""
    os.makedirs(dest_dir, exist_ok=True)
    tgz = os.path.join(dest_dir, "pkg.tgz")
    req = urllib.request.Request(url, headers={"User-Agent": "npm/10.9.0 node/v24.0.0 linux", "Accept": "application/octet-stream"})
    try:
        with urllib.request.urlopen(req, timeout=120) as r, open(tgz, "wb") as f:
            shutil.copyfileobj(r, f)
    except Exception as e:  # name the URL: a bare "HTTP Error 404" does not say which download failed
        raise RuntimeError("download %s failed: %s\n%s" % (url, e, download_diagnostics(url))) from None
    with tarfile.open(tgz) as tf:
        tf.extractall(dest_dir)
    return os.path.join(dest_dir, "package")


def provision_node(work, machine=None, fetch=fetch_tarball, registry=None):
    """REQ-1471: CI-only. Fetch the host-matching node and npm from the internal npm proxy into `work` and return a bin folder holding
    `node` and `npm` (to be put first on PATH). Nothing is installed into the product."""
    package, _ = node_build(machine or platform.machine())
    registry = registry or current_npm_registry()
    node_dir = fetch(npm_tarball_url(package, NODE_VERSION, registry), os.path.join(work, "node"))
    npm_dir = fetch(npm_tarball_url("npm", NPM_VERSION, registry), os.path.join(work, "npm"))
    bin_dir = os.path.join(work, "bin")
    os.makedirs(bin_dir, exist_ok=True)
    node = os.path.join(bin_dir, "node")
    shutil.copy(os.path.join(node_dir, "bin", "node"), node)
    os.chmod(node, os.stat(node).st_mode | stat.S_IXUSR | stat.S_IXGRP | stat.S_IXOTH)
    npm = os.path.join(bin_dir, "npm")
    with open(npm, "w") as f:
        f.write('#!/bin/sh\nexec "%s" "%s" "$@"\n' % (node, os.path.join(npm_dir, "bin", "npm-cli.js")))
    os.chmod(npm, 0o755)
    return bin_dir


def node_refusal(suite, which=shutil.which):
    """REQ-1471: serverless has no npm and nothing installs packages at run time (CLAUDE.md section 5), so the shell and frontend suites
    (npm ci, playwright) cannot run there; backend needs only node. Returns the refusal text, or None when the suite can run."""
    if suite in ("shell", "frontend"):
        return ("suite %s is GitHub-CI-only: it needs npm ci and playwright, and serverless installs no packages at run time; "
                "use the GitHub CI job of this commit as its proof" % suite)
    if suite == "backend" and not which("node"):
        return "suite backend needs node, which this serverless image does not provide; use the GitHub CI job of this commit as its proof"
    return None


def deps_refusal(suite, paths):
    """REQ-1471: the backend suite requires packages (express, ...) that serverless cannot install (no npm), so every file that needs one
    died MODULE_NOT_FOUND. paths: repo-relative files of the snapshot. Returns the refusal text, or None when the packages are present."""
    pkg, mods = "app/backend/package.json", "app/backend/node_modules/"
    if suite == "backend" and pkg in paths and not any(p.startswith(mods) for p in paths):
        return ("suite backend is GitHub-CI-only: app/backend declares packages and serverless installs none at run time "
                "(MODULE_NOT_FOUND); use the GitHub CI job of this commit as its proof")
    return None


def parse_shard(text):
    """'i/n' -> (i, n) with 1 <= i <= n."""
    m = re.fullmatch(r"(\d+)/(\d+)", text or "1/1")
    if not m or not (1 <= int(m.group(1)) <= int(m.group(2))):
        raise ValueError("shard must be i/n with 1 <= i <= n, got %r" % (text,))
    return int(m.group(1)), int(m.group(2))


def shard_files(files, i, n):
    """Stable split: the sorted list dealt round-robin; every file lands in exactly one shard."""
    return sorted(files)[i - 1::n]


def glob_matches(path, base, glob_text):
    """REQ-1471: callers pass `backend/test/req593*` (relative to app/), a suite-relative path, a basename, or a bare name like
    `rowGroups` (no extension). Match the repo path, the path under app/, the path under the suite folder, the basename, or the
    name before its first dot, so none of those selects zero files."""
    name = os.path.basename(path)
    under_app = path[len("app/"):] if path.startswith("app/") else path
    under_base = path[len(base) + 1:] if path.startswith(base + "/") else path
    return any(fnmatch.fnmatch(c, glob_text) for c in (path, under_app, under_base, name, name.split(".")[0]))


def select_paths(paths, suite, files_globs=""):
    """REQ-1471: the one selection rule, shared by the submitter (paths from `git ls-tree` of the SHA) and the runner (paths on disk)."""
    base, patterns = SUITE_ROOT[suite]
    found = {p for p in paths if p.startswith(base + "/") and "node_modules" not in p
             and any(fnmatch.fnmatch(os.path.basename(p), pat) for pat in patterns)}
    wanted = [g for g in (files_globs or "").split(",") if g]
    if wanted:
        found = {p for p in found if any(glob_matches(p, base, g) for g in wanted)}
    return sorted(found)


def collect(root, suite, files_globs=""):
    base, _ = SUITE_ROOT[suite]
    found = [os.path.relpath(p, root) for p in glob.glob(os.path.join(root, base, "**", "*"), recursive=True) if os.path.isfile(p)]
    return select_paths(found, suite, files_globs)


def preflight(suite, shard, paths, files_globs=""):  # paths None: static refusals only
    """REQ-1471: everything that can be known before a run is created. Returns the shard's files; raises ValueError with one clear
    message for a suite serverless cannot run, a --files filter that matches nothing, or an empty shard."""
    refusal = node_refusal(suite, which=lambda name: name)  # the submitter cannot see the image: only the static refusals apply
    if refusal:
        raise ValueError("REFUSED " + refusal)
    if paths is None:
        return []
    i, n = parse_shard(shard)
    matched = select_paths(paths, suite, files_globs)
    if not matched:
        raise ValueError("no test files match suite %s%s on this commit (looked under %s)" % (
            suite, " with --files %r" % files_globs if files_globs else "", SUITE_ROOT[suite][0]))
    mine = shard_files(matched, i, n)
    if not mine:
        raise ValueError("shard %d/%d of suite %s is empty: only %d files match, use at most %d shards" % (i, n, suite, len(matched), len(matched)))
    return mine


def counts_from(output):
    out = {}
    for key in ("passed", "failed", "error", "errors", "skipped"):
        m = re.search(r"(\d+) %s\b" % key, output)
        if m:
            out[key] = int(m.group(1))
    for key in ("pass", "fail", "skipped"):
        m = re.search(r"^# %s (\d+)" % key, output, re.M)
        if m:
            out["node_" + key] = int(m.group(1))
    return out


TAIL_LINES = 200
TEST_TIMEOUT = 600  # pytest --timeout per test; the job timeout must leave room above it (REQ-1471)


def first_failing_line(out, junit_bad=()):
    """REQ-1471: the one line that says why a run failed: the first failing test id, else the first error-looking output line."""
    if junit_bad:
        return "FAILING " + junit_bad[0]
    for line in out.splitlines():
        if re.search(r"\b(FAILED|ERROR|Error|Traceback|not ok|MODULE_NOT_FOUND)\b", line):
            return line.strip()[:300]
    return (out.strip().splitlines() or ["no output"])[-1][:300]


def junit_failures(path):
    """(tests, failing test ids) from a junit xml file; ([0, []]) when pytest died before writing it."""
    try:
        root = ET.parse(path).getroot()
    except (OSError, ET.ParseError):
        return 0, []
    cases = list(root.iter("testcase"))
    bad = ["%s::%s" % (c.get("classname", ""), c.get("name", "")) for c in cases if c.find("failure") is not None or c.find("error") is not None]
    return len(cases), bad


def summarize(code, out, junit_path=None):
    """The text a failed (or finished) run must surface: exit status, counts, failing tests, last TAIL_LINES lines."""
    why = "rc=%d" % code
    if code < 0:
        try:
            why += " (%s)" % signal.Signals(-code).name
        except ValueError:
            pass
    ran, bad = junit_failures(junit_path) if junit_path else (0, [])
    lines = ["SUMMARY %s counts=%s junit_tests=%d junit_failing=%d" % (why, counts_from(out), ran, len(bad))]
    lines += ["FAILING " + b for b in bad[:100]]
    lines += ["--- last %d lines of pytest output ---" % TAIL_LINES] + out.splitlines()[-TAIL_LINES:]
    return "\n".join(lines)


def test_host_env(env, own_ip=None):
    """REQ-1124: serverless refuses TCP to the loopback literal; tests bind INSPIRE_TEST_HOST, so export the job's own IPv4 (never override a set one)."""
    if env.get("INSPIRE_TEST_HOST"):
        return env
    if own_ip is None:
        import socket
        try:
            with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as probe:
                probe.connect(("192.0.2.1", 9))  # a UDP connect sends nothing: it only picks the outbound interface address
                own_ip = probe.getsockname()[0]
        except OSError:
            own_ip = ""
    return dict(env, INSPIRE_TEST_HOST=own_ip) if own_ip and not own_ip.startswith("127.") else env


def run(cmd, cwd, env=None):
    p = subprocess.run(cmd, cwd=cwd, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    return p.returncode, p.stdout


def init_git(root):
    """REQ-1460: the snapshot is a tarball without .git, so tests that run `git ls-files` exit 128. Index the extracted tree."""
    for cmd in (["git", "init", "-q"], ["git", "add", "-A"]):
        code, out = run(cmd, root)
        if code:
            print("git setup failed: " + out[-500:])
            return False
    return True


def main(sha, suite, shard, files_globs, snapshot):
    i, n = parse_shard(shard)
    work = tempfile.mkdtemp(prefix="inspire_ci_")
    local = os.path.join(work, "snap.tgz")
    shutil.copy(snapshot, local)
    root = os.path.join(work, "repo")
    os.makedirs(root)
    with tarfile.open(local) as tf:
        tf.extractall(root)
    print("snapshot %s -> %s (sha %s)" % (snapshot, root, sha))
    init_git(root)
    backend = os.path.join(root, "app", "backend")
    if suite == "backend":
        os.environ["PATH"] = provision_node(work) + os.pathsep + os.environ["PATH"]
        code, out = run(["node", "--version"], root)
        print("node %s (machine %s)" % (out.strip(), platform.machine()))
        if code:
            raise RuntimeError("provisioned node does not run: " + out[-500:])
        registry = current_npm_registry()
        for folder in (backend, os.path.join(root, "app", "frontend")):  # backend tests import frontend/src modules (react), so both install
            if os.path.exists(os.path.join(folder, "package-lock.json")):
                point_lockfile_at_registry(os.path.join(folder, "package-lock.json"), registry)
                code, out = run(["npm", "ci", "--registry", registry, "--replace-registry-host=never", "--omit=dev", "--ignore-scripts", "--no-audit", "--no-fund"], folder)
                if code:
                    raise RuntimeError("npm ci in %s failed (rc=%d): %s" % (os.path.relpath(folder, root), code, out[-1500:]))
                print("npm ci ok in " + os.path.relpath(folder, root))
    refusal = node_refusal(suite)
    if refusal:
        raise RuntimeError("REFUSED " + refusal)
    seen = [f for f in ("package.json", "node_modules/") if os.path.exists(os.path.join(backend, f))]
    refusal = deps_refusal(suite, ["app/backend/" + f for f in seen])
    if refusal:
        raise RuntimeError("REFUSED " + refusal)
    use = suite
    mine = shard_files(collect(root, use, files_globs), i, n)
    print("suite %s shard %d/%d: %d files" % (use, i, n, len(mine)))
    if not mine:
        raise RuntimeError("no test files selected: suite %s shard %d/%d files=%r" % (use, i, n, files_globs))
    if use in ("py", "installer"):
        code, out = run([sys.executable, "-m", "pip", "install", "-q"] + PIP_DEPS, root)
        print(out[-2000:] if code else "deps ok")
        pcode, pout, psig = import_probe(root, "psycopg")
        print("PROBE import psycopg: rc=%d signal=%s python=%s libc=%s\n%s" % (pcode, psig or "none", sys.version.split()[0], platform.libc_ver(), pout[-1500:]))
        mine, dropped = (list(mine), []) if pcode == 0 else drop_mentioning(root, mine, "psycopg")
        detail = "rc=%d signal=%s %s" % (pcode, psig or "none", pout)
        err = dropped_error(dropped, "psycopg", detail, bool(files_globs))
        if err and files_globs:
            raise RuntimeError(err)
        if dropped:
            print("SKIPPED %d files: psycopg does not import on this image: %s" % (len(dropped), ", ".join(dropped)))
        if not mine:
            raise RuntimeError("no test files left after dropping unimportable modules")
        junit = os.path.join(work, "junit.xml")
        env = test_host_env(dict(os.environ, PYTHONFAULTHANDLER="1", PYTHONUNBUFFERED="1"))
        for attempt in (1, 2):
            code, out = run([sys.executable, "-X", "faulthandler", "-m", "pytest", "-v", "-rfE", "-p", "no:cacheprovider", "--timeout=%d" % TEST_TIMEOUT,
                             "--junitxml=" + junit] + mine, root, env)
            # the abort is intermittent (a child probe can import psycopg fine while the pytest process aborts): on a signal death, drop the psycopg files once
            if code >= 0 or attempt == 2 or dropped:
                break
            mine, dropped = drop_mentioning(root, mine, "psycopg")
            if not dropped or not mine:
                break
            print("SKIPPED %d files: pytest died on a signal (rc=%d) importing psycopg: %s" % (len(dropped), code, ", ".join(dropped)))
            detail = "pytest died on signal rc=%d" % code
    else:
        cwd = os.path.join(root, "app")
        rel = [os.path.relpath(os.path.join(root, f), cwd) for f in mine]
        code, out = run(["node", "--test"] + rel, cwd, test_host_env(dict(os.environ)))  # REQ-1124: test servers bind the job IP, not loopback
    text = summarize(code, out, junit if use in ("py", "installer") else None)
    print(text)
    print("RESULT suite=%s shard=%d/%d sha=%s rc=%d counts=%s" % (use, i, n, sha, code, counts_from(out)))
    err = dropped_error(dropped, "psycopg", detail, False) if use in ("py", "installer") else None
    if err and not code:
        raise RuntimeError(err + "\n" + text[-4000:])
    if code:
        # the run's error field is the only text the Jobs API returns for a failed notebook task: put the tail in it
        bad = junit_failures(junit)[1] if use in ("py", "installer") else []
        raise RuntimeError("suite %s shard %d/%d failed (rc=%d): %s\n%s" % (use, i, n, code, first_failing_line(out, bad), text[-8000:]))
    return text


if __name__ == "__main__" and "dbutils" in globals():
    _get = dbutils.widgets.get  # noqa: F821
    dbutils.widgets.text("sha", ""); dbutils.widgets.text("suite", "py"); dbutils.widgets.text("shard", "1/1")  # noqa: F821,E702
    dbutils.widgets.text("files", ""); dbutils.widgets.text("snapshot", "")  # noqa: F821,E702
    try:
        dbutils.notebook.exit(main(_get("sha"), _get("suite"), _get("shard"), _get("files"), _get("snapshot"))[-4000:])  # noqa: F821
    except SystemExit as e:  # REQ-1471: a bare "SystemExit: 1" names nothing; say which suite and shard exited
        raise RuntimeError("suite %s shard %s exited with SystemExit(%s) outside the test run" % (_get("suite"), _get("shard"), e.code)) from None  # noqa: F821
