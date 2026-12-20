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


# REQ-1474: the node suites run on serverless. The image is aarch64 while /usr/local/bin/node is x86-64 (Exec format error) and npm is not on PATH,
# so the CI job (never the App or agent: the no-runtime-install rule is a product rule) fetches node and npm for the job's own architecture
# from the public npm registry and installs the suites' packages from it too. The internal npm proxy answers only the corp network:
# serverless got HTTP 404 from it on my-aws and a timeout on my-gcp, while the public registry answered 200 on both (as pypi.org does for pip).
NPM_REGISTRY = "https://registry.npmjs.org"
NODE_VERSION = "24.24.0"
NPM_VERSION = "11.6.2"
NODE_ARCH = {"aarch64": "arm64", "arm64": "arm64", "x86_64": "x64", "amd64": "x64"}
# Per node suite, the steps of its GitHub CI job (.github/workflows/ci.yml) and repo CLAUDE.md section 3: npm ci folders, the folder whose
# playwright pins chromium, whether `npm run build` runs, the folder node --test runs from, and its flags.
NODE_SUITE_SETUP = {
    "backend": {"npm": ("app/backend", "app/frontend"), "playwright": "app/frontend", "build": False, "cwd": "app", "flags": []},
    "frontend": {"npm": ("app/backend", "app/frontend"), "playwright": "app/frontend", "build": False, "cwd": "app/frontend",
                 "flags": ["--test-global-setup=test/ui/prebundle.mjs", "--test-timeout=120000"]},
    "shell": {"npm": ("app/agent/agent/app_shell/web",), "playwright": "app/agent/agent/app_shell/web", "build": True,
              "cwd": "app/agent/agent/app_shell/web", "flags": ["--test-timeout=120000"]},
}
NPM_FLAGS = ["--registry", NPM_REGISTRY, "--replace-registry-host=always", "--ignore-scripts", "--no-audit", "--no-fund"]


def node_package(machine=None):
    """npm package that carries the node binary for this machine (platform.machine(): aarch64 on serverless, x86_64 on a worker)."""
    machine = machine or platform.machine()
    if machine not in NODE_ARCH:
        raise RuntimeError("no node build for machine %r" % machine)
    return "node-linux-" + NODE_ARCH[machine]


def fetch_package(name, version, dest, opener=None):
    """Download name@version from the proxy, check the registry's sha1, extract to dest; returns dest/package."""
    import hashlib
    import json
    import urllib.request
    def default_opener(url):  # send npm's own headers, and name url+body on failure
        req = urllib.request.Request(url, headers={"User-Agent": "npm/11.6.2 node/v24.24.0 linux", "Accept": "application/vnd.npm.install-v1+json; q=1.0, application/json; q=0.8, */*"})
        try:
            return urllib.request.urlopen(req, timeout=300).read()
        except urllib.error.HTTPError as e:
            raise RuntimeError("GET %s -> HTTP %d: %s" % (url, e.code, e.read()[:300])) from None
    opener = opener or default_opener
    dist = json.loads(opener("%s/%s/%s" % (NPM_REGISTRY, name, version)))["dist"]
    blob = opener(dist["tarball"])
    if hashlib.sha1(blob).hexdigest() != dist["shasum"]:
        raise RuntimeError("checksum mismatch for %s@%s" % (name, version))
    os.makedirs(dest, exist_ok=True)
    tgz = os.path.join(dest, name.replace("/", "_") + ".tgz")
    with open(tgz, "wb") as fh:
        fh.write(blob)
    with tarfile.open(tgz) as tf:
        tf.extractall(dest)
    return os.path.join(dest, "package")


def node_toolchain(work, machine=None, opener=None):
    """(env, npm_cmd): PATH starts with a node of the job's architecture; npm runs as `node npm-cli.js`."""
    tools = os.path.join(work, "tools")
    node_dir = fetch_package(node_package(machine), NODE_VERSION, os.path.join(tools, "node"), opener)
    npm_dir = fetch_package("npm", NPM_VERSION, os.path.join(tools, "npm"), opener)
    node_bin = os.path.join(node_dir, "bin")
    os.chmod(os.path.join(node_bin, "node"), 0o755)
    env = dict(os.environ, PATH=node_bin + os.pathsep + os.environ.get("PATH", ""))
    return env, [os.path.join(node_bin, "node"), os.path.join(npm_dir, "bin", "npm-cli.js")]


def npm_install(root, env, npm_cmd, runner=None, suite="backend"):
    """npm ci in the suite's package folders (NODE_SUITE_SETUP); a failure raises with the npm output."""
    runner = runner or run
    for rel in NODE_SUITE_SETUP[suite]["npm"]:
        d = os.path.join(root, rel)
        if not os.path.exists(os.path.join(d, "package-lock.json")):
            continue
        code, out = runner(npm_cmd + ["ci"] + NPM_FLAGS, d, env)
        if code:
            raise RuntimeError("npm ci failed in %s (rc=%d): %s" % (rel, code, out[-1500:]))


def playwright_install(root, env, npm_cmd, runner=None, suite="backend"):
    """The browser tests drive the chromium build the suite's playwright pins (GitHub CI: .github/actions/playwright); fetch it into the
    job's own cache, then run the suite's build step. No-op without playwright; a failure raises with the output."""
    runner = runner or run
    setup = NODE_SUITE_SETUP[suite]
    d = os.path.join(root, setup["playwright"])
    cli = os.path.join(d, "node_modules", "playwright", "cli.js")
    if os.path.exists(cli):
        code, out = runner([npm_cmd[0], cli, "install", "chromium"], d, env)
        if code:
            raise RuntimeError("playwright install chromium failed (rc=%d): %s" % (code, out[-1500:]))
    if setup["build"]:
        code, out = runner(npm_cmd + ["run", "-s", "build"], os.path.join(root, setup["cwd"]), env)
        if code:
            raise RuntimeError("npm run build failed in %s (rc=%d): %s" % (setup["cwd"], code, out[-1500:]))


def run_node_suite(root, files, env, suite="backend"):
    """node --test on repo-relative files from the suite's own folder with its flags (repo CLAUDE.md section 3); returns (rc, output)."""
    setup = NODE_SUITE_SETUP[suite]
    cwd = os.path.join(root, setup["cwd"])
    return run(["node", "--test"] + setup["flags"] + [os.path.relpath(os.path.join(root, f), cwd) for f in files], cwd, env)  # PATH starts with our node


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


def preflight(suite, shard, paths, files_globs=""):  # paths None: nothing to check
    """REQ-1471: everything that can be known before a run is created. Returns the shard's files; raises ValueError with one clear
    message for a --files filter that matches nothing, or an empty shard."""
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
        env, npm_cmd = node_toolchain(work)
        npm_install(root, env, npm_cmd, suite=use)
        playwright_install(root, env, npm_cmd, suite=use)
        code, out = run_node_suite(root, mine, env, suite=use)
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
