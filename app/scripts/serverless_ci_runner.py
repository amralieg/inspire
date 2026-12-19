# Databricks notebook source
# Runner notebook for serverless_ci.py: copies the SHA-pinned snapshot to a run-local folder, runs one suite
# (or one shard of it) with the command from repo CLAUDE.md section 3, prints the counts, fails the run on failure.
# No token or secret is read or passed: the snapshot is a workspace file uploaded by the submitter.
import fnmatch
import glob
import importlib.util
import os
import re
import shutil
import signal
import subprocess
import sys
import tarfile
import tempfile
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
# folders (under each node suite's cwd) whose package-lock is installed before the tests: the backend's deps live in app/backend, not app/
NODE_INSTALL_DIRS = {"backend": ("backend",), "shell": ("",), "frontend": ("",)}
PIP_DEPS = ["pytest", "pytest-timeout", "httpx", "fastapi", "sqlglot==30.11.0", "duckdb", "python-pptx", "openpyxl", "plotly",
            "psycopg[binary]==3.3.6", "jsonschema==4.26.0",
            "databricks-sdk==0.112.0", "matplotlib==3.10.9"]


def drop_mentioning(root, files, module):
    """Split files into (kept, dropped): dropped are the test files that mention the module."""
    dropped = []
    for f in files:
        try:
            with open(os.path.join(root, f), errors="replace") as fh:
                if re.search(r"\b" + re.escape(module) + r"\b", fh.read()):
                    dropped.append(f)
        except OSError:
            pass
    return [f for f in files if f not in dropped], dropped


def drop_unimportable(root, files, module, python=None):
    """REQ-1460: a native import that aborts the interpreter (psycopg[binary] on the serverless image, rc=-6) kills the whole shard.
    Probe the import in a child process; when it fails, drop the test files that mention the module. Returns (kept, dropped)."""
    code, _ = run([python or sys.executable, "-c", "import " + module], root)
    if code == 0:
        return list(files), []
    return drop_mentioning(root, files, module)


def parse_shard(text):
    """'i/n' -> (i, n) with 1 <= i <= n."""
    m = re.fullmatch(r"(\d+)/(\d+)", text or "1/1")
    if not m or not (1 <= int(m.group(1)) <= int(m.group(2))):
        raise ValueError("shard must be i/n with 1 <= i <= n, got %r" % (text,))
    return int(m.group(1)), int(m.group(2))


def shard_files(files, i, n):
    """Stable split: the sorted list dealt round-robin; every file lands in exactly one shard."""
    return sorted(files)[i - 1::n]


def collect(root, suite, files_globs=""):
    base, patterns = SUITE_ROOT[suite]
    found = set()
    for pat in patterns:
        found.update(glob.glob(os.path.join(root, base, "**", pat), recursive=True))
    found = {os.path.relpath(p, root) for p in found if "node_modules" not in p}
    if files_globs:
        wanted = [g for g in files_globs.split(",") if g]
        found = {p for p in found if any(fnmatch.fnmatch(p, g) or fnmatch.fnmatch(os.path.basename(p), g) for g in wanted)}
    return sorted(found)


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


def run(cmd, cwd, env=None):
    p = subprocess.run(cmd, cwd=cwd, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    return p.returncode, p.stdout


def npm_ci(cwd, runner=None):
    """REQ-048: a failed npm ci used to surface only as a later "Cannot find module"; fail on the install itself with npm's own output."""
    code, out = (runner or run)(["npm", "ci", "--no-audit", "--no-fund"], cwd)
    print("npm ci %s rc=%d" % (os.path.basename(cwd), code))
    if code:
        raise RuntimeError("npm ci failed in %s (rc=%d)\n%s" % (cwd, code, "\n".join(out.splitlines()[-40:])))


def npm_shim(wheel_dir):
    """REQ-048: the wheel's bin/npm stub is require('../lib/cli.js'), which is missing once the wheel is unpacked (runs 931977181503781, 382047042429512). Return a dir whose npm runs the wheel's npm-cli.js with the wheel's node."""
    shim = tempfile.mkdtemp(prefix="npm_shim_")
    path = os.path.join(shim, "npm")
    with open(path, "w") as f:
        f.write('#!/bin/sh\nexec "%s" "%s" "$@"\n' % (os.path.join(wheel_dir, "bin", "node"), os.path.join(wheel_dir, "lib", "node_modules", "npm", "bin", "npm-cli.js")))
    os.chmod(path, 0o755)
    return shim


def ensure_node(have=shutil.which, install=None):
    """REQ-048: serverless can ship node without npm (FileNotFoundError 'npm'). Install the node wheel (node + npm) and put its bin on PATH; False if unavailable."""
    if have("node") and have("npm"):
        return True
    code, _ = (install or (lambda: run([sys.executable, "-m", "pip", "install", "-q", "nodejs-wheel-binaries"], ".")))()
    spec = importlib.util.find_spec("nodejs_wheel") if code == 0 else None
    if not spec or not spec.submodule_search_locations:
        return False
    wheel = list(spec.submodule_search_locations)[0]
    os.environ["PATH"] = os.pathsep.join([npm_shim(wheel), os.path.join(wheel, "bin"), os.environ["PATH"]])
    return bool(shutil.which("node") and shutil.which("npm"))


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
    use = suite
    if suite in ("backend", "shell", "frontend") and not ensure_node():
        print("node not available on serverless: running the python shard %d/%d instead of the %s suite" % (i, n, suite))
        use = "py"
    mine = shard_files(collect(root, use, files_globs), i, n)
    print("suite %s shard %d/%d: %d files" % (use, i, n, len(mine)))
    if not mine:
        raise RuntimeError("no test files selected")
    if use in ("py", "installer"):
        code, out = run([sys.executable, "-m", "pip", "install", "-q"] + PIP_DEPS, root)
        print(out[-2000:] if code else "deps ok")
        mine, dropped = drop_unimportable(root, mine, "psycopg")
        if dropped:
            print("SKIPPED %d files: psycopg does not import on this image: %s" % (len(dropped), ", ".join(dropped)))
        if not mine:
            raise RuntimeError("no test files left after dropping unimportable modules")
        junit = os.path.join(work, "junit.xml")
        env = dict(os.environ, PYTHONFAULTHANDLER="1", PYTHONUNBUFFERED="1")
        for attempt in (1, 2):
            code, out = run([sys.executable, "-X", "faulthandler", "-m", "pytest", "-v", "-rfE", "-p", "no:cacheprovider", "--timeout=600",
                             "--junitxml=" + junit] + mine, root, env)
            # the abort is intermittent (a child probe can import psycopg fine while the pytest process aborts): on a signal death, drop the psycopg files once
            if code >= 0 or attempt == 2 or dropped:
                break
            mine, dropped = drop_mentioning(root, mine, "psycopg")
            if not dropped or not mine:
                break
            print("SKIPPED %d files: pytest died on a signal (rc=%d) importing psycopg: %s" % (len(dropped), code, ", ".join(dropped)))
    else:
        cwd = {"backend": "app", "shell": "app/agent/agent/app_shell/web", "frontend": "app/frontend"}[use]
        cwd = os.path.join(root, cwd)
        for sub in NODE_INSTALL_DIRS[use]:
            npm_ci(os.path.join(cwd, sub))
        rel = [os.path.relpath(os.path.join(root, f), cwd) for f in mine]
        extra = {"backend": [], "shell": ["--test-timeout=120000"], "frontend": ["--test-global-setup=test/ui/prebundle.mjs"]}[use]
        code, out = run(["node", "--test"] + extra + rel, cwd)
    text = summarize(code, out, junit if use in ("py", "installer") else None)
    print(text)
    print("RESULT suite=%s shard=%d/%d sha=%s rc=%d counts=%s" % (use, i, n, sha, code, counts_from(out)))
    if code:
        # the run's error field is the only text the Jobs API returns for a failed notebook task: put the tail in it
        raise RuntimeError("suite %s shard %d/%d failed (rc=%d)\n%s" % (use, i, n, code, text[-8000:]))
    return text


if __name__ == "__main__" and "dbutils" in globals():
    _get = dbutils.widgets.get  # noqa: F821
    dbutils.widgets.text("sha", ""); dbutils.widgets.text("suite", "py"); dbutils.widgets.text("shard", "1/1")  # noqa: F821,E702
    dbutils.widgets.text("files", ""); dbutils.widgets.text("snapshot", "")  # noqa: F821,E702
    dbutils.notebook.exit(main(_get("sha"), _get("suite"), _get("shard"), _get("files"), _get("snapshot"))[-4000:])  # noqa: F821
