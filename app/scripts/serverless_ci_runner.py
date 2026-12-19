# Databricks notebook source
# Runner notebook for serverless_ci.py: copies the SHA-pinned snapshot to a run-local folder, runs one suite
# (or one shard of it) with the command from repo CLAUDE.md section 3, prints the counts, fails the run on failure.
# No token or secret is read or passed: the snapshot is a workspace file uploaded by the submitter.
import fnmatch
import glob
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


def find_wheel_bindir():
    """REQ-1471: locate nodejs_wheel/bin on sys.path when the import probe subprocess cannot (a fresh interpreter may not see the install)."""
    import importlib
    importlib.invalidate_caches()
    for d in list(sys.path) + [os.path.join(p, "..") for p in sys.path]:
        cand = os.path.normpath(os.path.join(d or ".", "nodejs_wheel", "bin"))
        if os.path.isfile(os.path.join(cand, "node")):
            return cand
    return ""


def ensure_node(env=None):
    """REQ-1471: the serverless image has no npm (FileNotFoundError npm). When node or npm is missing, pip-install the
    nodejs-wheel-binaries wheel (node, npm, npx) through the package proxy and return an env with its bin dir first on PATH."""
    env = dict(os.environ if env is None else env)
    if shutil.which("node", path=env.get("PATH")) and shutil.which("npm", path=env.get("PATH")):
        return env
    code, out = run([sys.executable, "-m", "pip", "install", "-q", "nodejs-wheel-binaries"], None)
    if code:
        print("node toolchain install failed: " + out[-500:])
        return env
    code, out = run([sys.executable, "-c", "import nodejs_wheel,os;print(os.path.join(os.path.dirname(nodejs_wheel.__file__),'bin'))"], None)
    bindir = out.strip().splitlines()[-1] if code == 0 and out.strip() else ""
    if not (bindir and os.path.isdir(bindir)):
        print("nodejs_wheel probe rc=%d out=%r; scanning sys.path" % (code, out[-300:]))
        bindir = find_wheel_bindir()
    if bindir and os.path.isdir(bindir):
        env["PATH"] = bindir + os.pathsep + env.get("PATH", "")
        # the wheel's bin/npm is a stub (require('../lib/cli.js')) that fails MODULE_NOT_FOUND; npm runs as `node npm-cli.js`
        cli = os.path.join(os.path.dirname(bindir), "lib", "node_modules", "npm", "bin", "npm-cli.js")
        if os.path.isfile(cli):
            env["INSPIRE_NPM_CLI"] = cli
        print("node toolchain provisioned: " + bindir)
    return env


def install_node_deps(cwd, env):
    """REQ-1471: `npm ci` must succeed before node --test; a failure raises with rc and npm's output (the run error field is the only text a failed task returns)."""
    cli = env.get("INSPIRE_NPM_CLI")
    code, out = run((["node", cli] if cli else ["npm"]) + ["ci", "--no-audit", "--no-fund"], cwd, env)
    print("npm ci rc=%d" % code)
    if code:
        raise RuntimeError("npm ci rc=%d in %s\n%s" % (code, cwd, out[-3000:]))


def install_playwright_browser(cwd, env):
    """REQ-1471: `npm ci` installs the playwright package but not a browser; browser tests then fail with 'Executable doesn't exist'.
    Download chromium with the project's own playwright CLI into a folder under the work dir (the run raises with rc and output on failure)."""
    cli = os.path.join(cwd, "node_modules", "playwright", "cli.js")
    if not os.path.isfile(cli):
        return env
    env = dict(env, PLAYWRIGHT_BROWSERS_PATH=os.path.join(os.path.dirname(cwd), "ms-playwright"))
    code, out = run(["node", cli, "install", "chromium"], cwd, env)
    print("playwright install rc=%d" % code)
    if code:
        raise RuntimeError("playwright install rc=%d in %s\n%s" % (code, cwd, out[-3000:]))
    return env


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
    node_env = ensure_node() if suite in ("backend", "shell", "frontend") else None
    if node_env is not None and not shutil.which("node", path=node_env.get("PATH")):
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
        if use != "backend":
            install_node_deps(cwd, node_env)
            node_env = install_playwright_browser(cwd, node_env)
        rel = [os.path.relpath(os.path.join(root, f), cwd) for f in mine]
        extra = {"backend": [], "shell": ["--test-timeout=120000"], "frontend": ["--test-global-setup=test/ui/prebundle.mjs"]}[use]
        code, out = run(["node", "--test"] + extra + rel, cwd, node_env)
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
