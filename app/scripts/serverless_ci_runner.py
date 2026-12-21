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
    "frontend": ("app/frontend/test", ("*.test.mjs",)),  # REQ-1530: unit tests beside test/ui/ (callers name `ui/x` or `x`)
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


# REQ-1530: the node suites run on serverless. The job (never the product App or the agent notebook) gets node from the
# `nodejs-wheel-binaries` wheel (pip is the one installer serverless offers; the image's /usr/local/bin/node is a wrong-arch stub),
# then `npm ci` per package folder and Playwright chromium, all inside this run's folder.
NODE_DEPS = ["nodejs-wheel-binaries"]
NPM_DIRS = {  # suite -> package folders (repo-relative) to `npm ci`; the first is where the tests run
    "backend": ["app/backend", "app/frontend"],
    "frontend": ["app/frontend", "app/backend"],
    "shell": ["app/agent/agent/app_shell/web"],
}
NODE_SUITES = tuple(NPM_DIRS)
BROWSER_SUITES = ("frontend", "shell")


def node_bin_dir(shim_dir=None):
    """Folder whose node, npm and npx work. The wheel's own bin/npm is a stub that cannot find ../lib/cli.js, so write shims
    that run npm-cli.js and npx-cli.js with the wheel's node. None when the wheel is not installed."""
    try:
        import nodejs_wheel
    except ImportError:
        return None
    root = os.path.dirname(nodejs_wheel.__file__)
    node = os.path.join(root, "bin", "node")
    cli = {n: glob.glob(os.path.join(root, "**", "bin", n + "-cli.js"), recursive=True) for n in ("npm", "npx")}
    if not os.path.exists(node) or not all(cli.values()):
        return None
    shim_dir = shim_dir or tempfile.mkdtemp(prefix="node_shims_")
    for n, found in cli.items():
        path = os.path.join(shim_dir, n)
        with open(path, "w") as fh:
            fh.write('#!/bin/sh\nexec "%s" "%s" "$@"\n' % (node, found[0]))
        os.chmod(path, 0o755)
    os.symlink(node, os.path.join(shim_dir, "node")) if not os.path.exists(os.path.join(shim_dir, "node")) else None
    return shim_dir


def node_env(env, bindir, work):
    """Env for node/npm steps: the wheel's bin first on PATH, npm cache and chromium inside the run folder."""
    return dict(env, PATH=bindir + os.pathsep + env.get("PATH", ""), npm_config_cache=os.path.join(work, "npm-cache"),
                PLAYWRIGHT_BROWSERS_PATH=os.path.join(work, "pw-browsers"), npm_config_update_notifier="false")


def node_commands(suite, files):
    """[(cwd relative to repo root, argv)] that install, then run, a node suite. files: repo-relative test files."""
    cmds = [(d, ["npm", "ci", "--no-audit", "--no-fund"]) for d in NPM_DIRS[suite]]
    if suite in BROWSER_SUITES:
        cmds.append((NPM_DIRS[suite][0], ["npx", "playwright", "install", "chromium"]))
    cwd = NPM_DIRS[suite][0] if suite != "backend" else "app"
    rel = [os.path.relpath(f, cwd) for f in files]
    test = ["node", "--test"]
    if suite == "shell":
        cmds.append((cwd, ["npm", "run", "-s", "build"]))  # CI builds the shell before its tests
        test += ["--test-timeout=120000"]
    if suite == "frontend":
        test += ["--test-timeout=120000"]
        if any(f.startswith("app/frontend/test/ui/") for f in files):
            test += ["--test-global-setup=test/ui/prebundle.mjs"]
    cmds.append((cwd, test + rel))
    return cmds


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


UBUNTU_MIRROR = "http://ports.ubuntu.com/ubuntu-ports"
UBUNTU_INDEXES = ("noble/main", "noble/universe", "noble-updates/main", "noble-updates/universe")  # later entries win: newest build


def parse_install_deps(text):
    """Package names from the `apt-get install ...` line that `playwright install-deps --dry-run` prints."""
    for line in text.splitlines():
        m = re.search(r"apt-get install\b(.*)", line)
        if m:
            return [t for t in m.group(1).split() if re.fullmatch(r"[a-z0-9][a-z0-9+.\-]+", t) and not t.startswith("-")]
    return []


def parse_packages(text):
    """{package: (filename, [dependency package names])} from Debian Packages text; the first alternative of each Depends entry."""
    out = {}
    for block in text.split("\n\n"):
        f = dict(re.findall(r"^([A-Za-z-]+): (.*)$", block, re.M))
        if "Package" in f and "Filename" in f:
            deps = [re.split(r"[ (:]", d.split("|")[0].strip())[0] for d in f.get("Depends", "").split(",") if d.strip()]
            out[f["Package"]] = (f["Filename"], deps)
    return out


def missing_closure(wanted, index, installed):
    """Packages to fetch: `wanted` and, transitively, their dependencies, minus what the image has. Unknown names are skipped."""
    todo, seen = list(wanted), set()
    while todo:
        name = todo.pop()
        if name in seen or name in installed or name not in index:
            continue
        seen.add(name)
        todo.extend(index[name][1])
    return sorted(seen)


def chromium_libs(root_cwd, env, work):
    """REQ-1530: the serverless image lacks some of chromium's shared libraries and has no root. Read playwright's package list, fetch
    the missing .debs from the Ubuntu mirror, extract them into the run folder and return the extra LD_LIBRARY_PATH (job-local)."""
    import gzip
    import urllib.request
    code, out = run(["npx", "playwright", "install-deps", "--dry-run", "chromium"], root_cwd, env)
    wanted = parse_install_deps(out)
    print("playwright system packages: %d (rc=%d)" % (len(wanted), code))
    index = {}
    for part in UBUNTU_INDEXES:
        with urllib.request.urlopen("%s/dists/%s/binary-arm64/Packages.gz" % (UBUNTU_MIRROR, part), timeout=120) as r:
            index.update(parse_packages(gzip.decompress(r.read()).decode("utf-8", "replace")))
    installed = {p for p in index if run(["dpkg", "-s", p], work)[0] == 0}
    todo = missing_closure(wanted, index, installed)
    dest = os.path.join(work, "syslibs")
    os.makedirs(dest, exist_ok=True)
    for name in todo:
        deb = os.path.join(work, name + ".deb")
        urllib.request.urlretrieve("%s/%s" % (UBUNTU_MIRROR, index[name][0]), deb)
        run(["dpkg-deb", "-x", deb, dest], work)
        os.remove(deb)
    print("fetched %d packages into %s" % (len(todo), dest))
    libs = [os.path.join(dest, d, "aarch64-linux-gnu") for d in ("usr/lib", "lib")]
    return os.pathsep.join(libs + [env.get("LD_LIBRARY_PATH", "")]).rstrip(os.pathsep)


def run_node_suite(root, work, suite, files):
    """REQ-1530: install node, npm packages and chromium inside the job, then run the node tests. Returns (rc, output); a failed
    install step is that run's failure (rc of the step) with its output, never a silent skip."""
    bindir = node_bin_dir()
    if not bindir:
        return 1, "REFUSED node is missing: the nodejs-wheel-binaries wheel is not installed in this job environment"
    env = node_env(test_host_env(dict(os.environ, PYTHONUNBUFFERED="1")), bindir, work)
    log = []
    for cwd, argv in node_commands(suite, files):
        code, out = run(argv, os.path.join(root, cwd), env)
        if not code and argv[:3] == ["npx", "playwright", "install"]:
            env = dict(env, LD_LIBRARY_PATH=chromium_libs(os.path.join(root, cwd), env, work))
        log.append("$ (%s) %s -> rc=%d" % (cwd, " ".join(argv[:4]), code))
        if code and argv[0] != "node":
            return code, "\n".join(log) + "\nSETUP STEP FAILED\n" + out[-6000:]
        if argv[0] == "node":
            return code, "\n".join(log) + "\n" + out
        print(log[-1])
    return 1, "no test command"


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
        code, out = run_node_suite(root, work, use, mine)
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
