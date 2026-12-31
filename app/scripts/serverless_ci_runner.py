# Databricks notebook source
# Runner notebook for serverless_ci.py: copies the SHA-pinned snapshot to a run-local folder, runs one suite
# (or one shard of it) with the command from repo CLAUDE.md section 3, prints the counts, fails the run on failure.
# No token or secret is read or passed: the snapshot is a workspace file uploaded by the submitter.
import fnmatch
import glob
import hashlib
import itertools
import json
import os
import platform
import re
import shutil
import signal
import subprocess
import sys
import tarfile
import tempfile
import threading
import time
import xml.etree.ElementTree as ET

SUITES = ("py", "installer", "scripts", "backend", "shell", "frontend", "appzip", "livewalk")
PY_SUITES = ("py", "installer", "scripts")
# pytest collects test_*.py and *_test.py; the node suites collect *.test.js / *.test.mjs
SUITE_ROOT = {
    "py": ("app/agent/tests", ("test_*.py", "*_test.py")),
    "installer": ("app/installer/test", ("test_*.py", "*_test.py")),
    "scripts": ("app/scripts/test", ("test_*.py",)),
    "backend": ("app/backend/test", ("*.test.js",)),
    "shell": ("app/agent/agent/app_shell/web/test", ("*.test.mjs",)),
    "frontend": ("app/frontend/test", ("*.test.mjs",)),
    "appzip": ("app/scripts/test", ("*.test.mjs",)),
    "livewalk": ("app/scripts/live_walk/test", ("*.test.mjs",)),
}
DEPS_DIRS = {"backend": ("app/backend", "app/frontend"), "shell": ("app/agent/agent/app_shell/web",), "frontend": ("app/frontend", "app/backend"), "appzip": ("app/backend", "app/frontend"), "livewalk": ("app/frontend", "app/backend")}
NODE_ONLY_SUITES = ("py",)
BROWSER_FILE_CONCURRENCY = 3
NODE_TEST_TIMEOUT_MS = 300000  # REQ-1227: 120 s killed contrast, trackpad and recording-walk tests on loaded shards
NODE_CMD = {
    "backend": ("app", (), ("node", "--test", "--test-timeout=%d" % NODE_TEST_TIMEOUT_MS, "--test-force-exit")),
    "appzip": ("app", (), ("node", "--test", "--test-timeout=%d" % NODE_TEST_TIMEOUT_MS)),
    "livewalk": ("app", (), ("node", "--test", "--test-timeout=%d" % NODE_TEST_TIMEOUT_MS)),
    "shell": ("app/agent/agent/app_shell/web", ("npm", "run", "-s", "build"), ("node", "--test", "--test-concurrency=%d" % BROWSER_FILE_CONCURRENCY, "--test-timeout=%d" % NODE_TEST_TIMEOUT_MS, "--test-force-exit")),
    "frontend": ("app/frontend", (), ("node", "--test", "--test-concurrency=%d" % BROWSER_FILE_CONCURRENCY, "--test-timeout=%d" % NODE_TEST_TIMEOUT_MS, "--test-force-exit", "--test-global-setup=test/ui/prebundle.mjs")),
}
IMPORT_CAP = 50 * 1024 * 1024
PART_BYTES = 32 * 1024 * 1024
NODE_DIR, BROWSERS_DIR = ".ci-node", ".ci-pw"
OFFICE_DIR = ".ci-office"
FONTS_CONF = '<?xml version="1.0"?>\n<fontconfig><dir>%s</dir><include ignore_missing="yes">%s</include><dir>/usr/share/fonts</dir></fontconfig>\n'
PIP_DEPS = ["pytest", "pytest-timeout", "httpx", "fastapi", "sqlglot==30.11.0", "duckdb", "python-pptx", "openpyxl", "plotly",
            "psycopg[binary]==3.3.6", "jsonschema==4.26.0",
            "databricks-sdk==0.112.0", "matplotlib==3.10.9"]


def drop_mentioning(root, files, module):
    """Split files into (kept, dropped): dropped are the test files that import the module (REQ-1475: a string that only names it, such as a
    requirements line, does not make a file unimportable) and, transitively, the files that import a dropped file by its module name (D-G50-3:
    req528_auto_storage_test imports v146_lakebase_build_test imports v145_lakebase_test imports psycopg)."""
    uses = re.compile(r"^\s*(?:import|from)\s+" + re.escape(module) + r"\b|importorskip\(\s*[\"']" + re.escape(module), re.M)
    texts = {}
    for f in files:
        try:
            with open(os.path.join(root, f), errors="replace") as fh:
                texts[f] = fh.read()
        except OSError:
            pass
    dropped = [f for f in files if f in texts and uses.search(texts[f])]
    grew = bool(dropped)
    while grew:
        grew = False
        stems = "|".join(re.escape(os.path.splitext(os.path.basename(d))[0]) for d in dropped)
        via = re.compile(r"^\s*(?:import|from)\s+(?:" + stems + r")\b", re.M)
        for f in files:
            if f in texts and f not in dropped and via.search(texts[f]):
                dropped.append(f)
                grew = True
    dropped = [f for f in files if f in dropped]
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


def node_refusal(suite, which=shutil.which, bundled=False):
    """REQ-1471: serverless has no npm and nothing installs packages at run time (CLAUDE.md section 5), so the shell and frontend suites
    (npm ci, playwright) cannot run there; backend needs only node. Returns the refusal text, or None when the suite can run."""
    if bundled:
        return None
    if suite in ("shell", "frontend"):
        return ("suite %s needs npm ci and playwright, and serverless installs no packages at run time; "
                "rerun the same command with --node-deps of serverless_ci.py, which ships node, the packages and the browsers" % suite)
    if suite in ("backend", "appzip", "livewalk") and not which("node"):
        return "suite %s needs node, which this serverless image does not provide; rerun the same command with --node-deps of serverless_ci.py" % suite
    return None


def deps_refusal(suite, paths, bundled=False):
    """REQ-1471: the backend suite requires packages (express, ...) that serverless cannot install (no npm), so every file that needs one
    died MODULE_NOT_FOUND. paths: repo-relative files of the snapshot. Returns the refusal text, or None when the packages are present."""
    if bundled:
        return None
    pkg, mods = "app/backend/package.json", "app/backend/node_modules/"
    if suite in ("backend", "appzip") and pkg in paths and not any(p.startswith(mods) for p in paths):
        return ("suite %s needs app/backend packages and serverless installs none at run time (MODULE_NOT_FOUND); "
                "rerun the same command with --node-deps of serverless_ci.py" % suite)
    return None


def sha256_file(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for block in iter(lambda: f.read(1 << 20), b""):
            h.update(block)
    return h.hexdigest()


def split_parts(path, out_dir, part_bytes=None):
    part_bytes = part_bytes or PART_BYTES
    parts, whole = [], sha256_file(path)
    with open(path, "rb") as f:
        for k in itertools.count():
            block = f.read(part_bytes)
            if not block:
                break
            name = "part-%s-%03d.bin" % (whole[:16], k)
            with open(os.path.join(out_dir, name), "wb") as out:
                out.write(block)
            parts.append({"name": name, "size": len(block), "sha256": hashlib.sha256(block).hexdigest()})
    return {"sha256": whole, "size": os.path.getsize(path), "parts": parts}


def join_parts(manifest, part_dir, dest):
    whole = hashlib.sha256()
    with open(dest, "wb") as out:
        for p in manifest["parts"]:
            src = os.path.join(part_dir, p["name"])
            with open(src, "rb") as f:
                block = f.read()
            if len(block) != p["size"] or hashlib.sha256(block).hexdigest() != p["sha256"]:
                raise RuntimeError("deps bundle part %s does not match its manifest" % p["name"])
            whole.update(block)
            out.write(block)
    if whole.hexdigest() != manifest["sha256"]:
        raise RuntimeError("deps bundle does not match its manifest sha256")
    return dest


def pick_deps(deps, machine=None):
    machine = machine or platform.machine()
    bundles = dict(e.split("=", 1) for e in deps.split(","))
    if machine not in bundles:
        raise RuntimeError("no deps bundle for this machine %s (bundles: %s)" % (machine, ", ".join(sorted(bundles))))
    return bundles[machine]


ZIP_SHIM = """#!%s
import os, sys, zipfile
args = [a for a in sys.argv[1:] if not a.startswith("-")]
out, paths = os.path.abspath(args[0]), args[1:] or ["."]
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
    for top in paths:
        for d, _, names in os.walk(top):
            for n in sorted(names):
                full = os.path.join(d, n)
                z.write(full, os.path.normpath(full))
"""


def install_bundle(manifest_path, root, work, tools=None):
    tools = tools or root
    with open(manifest_path) as f:
        manifest = json.load(f)
    local = join_parts(manifest, os.path.dirname(manifest_path), os.path.join(work, "deps.tgz"))
    with tarfile.open(local) as tf:
        members = tf.getmembers()
        is_tool = lambda m: m.name.split("/")[0] in (NODE_DIR, BROWSERS_DIR, OFFICE_DIR)
        tf.extractall(tools, members=[m for m in members if is_tool(m)])
        tf.extractall(root, members=[m for m in members if not is_tool(m)])
    os.remove(local)
    bin_dir = os.path.join(tools, NODE_DIR, "bin")
    if not shutil.which("zip"):
        os.makedirs(bin_dir, exist_ok=True)
        shim = os.path.join(bin_dir, "zip")
        with open(shim, "w") as f:
            f.write(ZIP_SHIM % sys.executable)
        os.chmod(shim, 0o755)
    env = dict(os.environ, PATH=bin_dir + os.pathsep + os.environ.get("PATH", ""))
    if os.path.isdir(os.path.join(tools, BROWSERS_DIR)):
        env["PLAYWRIGHT_BROWSERS_PATH"] = os.path.join(tools, BROWSERS_DIR)
        if os.path.isdir(os.path.join(tools, BROWSERS_DIR, "lib")):
            env["LD_LIBRARY_PATH"] = os.pathsep.join(x for x in (os.path.join(tools, BROWSERS_DIR, "lib"), os.environ.get("LD_LIBRARY_PATH")) if x)
    office = os.path.join(tools, OFFICE_DIR)
    if os.path.isdir(office):
        env["PATH"] = os.pathsep.join([bin_dir, os.path.join(office, "usr", "bin"), os.environ.get("PATH", "")])
        libs = [os.path.join(office, "usr", "lib", "libreoffice", "program")] + glob.glob(os.path.join(office, "usr", "lib", "*-linux-gnu"))
        env["LD_LIBRARY_PATH"] = os.pathsep.join(x for x in libs + [env.get("LD_LIBRARY_PATH")] if x)
        conf = os.path.join(office, "fonts.conf")
        with open(conf, "w") as f:
            f.write(FONTS_CONF % (os.path.join(office, "usr", "share", "fonts"), os.path.join(office, "etc", "fonts", "conf.d")))
        env["FONTCONFIG_FILE"] = conf
    return env


def node_version():
    try:
        p = subprocess.run(["node", "--version"], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True)
    except OSError:
        return ""
    return p.stdout.strip() if p.returncode == 0 else ""


MIN_NODE_MAJOR = 24


def require_node(env):
    exe = shutil.which("node", path=env["PATH"])
    ver = subprocess.run([exe, "--version"], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, env=env).stdout.strip()
    m = re.match(r"v(\d+)\.", ver)
    if not m or int(m.group(1)) < MIN_NODE_MAJOR:
        raise RuntimeError("REFUSED node %s at %s is older than v%d (--test-global-setup needs it)" % (ver or "unknown", exe, MIN_NODE_MAJOR))
    return "node %s at %s" % (ver, exe)


def parse_shard(text):
    """'i/n' -> (i, n) with 1 <= i <= n."""
    m = re.fullmatch(r"(\d+)/(\d+)", text or "1/1")
    if not m or not (1 <= int(m.group(1)) <= int(m.group(2))):
        raise ValueError("shard must be i/n with 1 <= i <= n, got %r" % (text,))
    return int(m.group(1)), int(m.group(2))


def shard_files(files, i, n):
    """Stable split: the sorted list dealt round-robin; every file lands in exactly one shard."""
    return sorted(files)[i - 1::n]


SHARD_CAP_S = 1200
FILE_DEFAULT_S = 4.0
DURATIONS_PATH = "app/scripts/ci_durations.json"


def load_durations(root):
    try:
        with open(os.path.join(root, DURATIONS_PATH), encoding="utf-8") as f:
            recorded = {k: float(v) for k, v in json.load(f).items()}
    except (OSError, ValueError, AttributeError):
        return {}
    return with_unrecorded(recorded, {s: collect(root, s) for s in SUITE_SHARD_CAP_S})


def balanced_shards(files, n, durations=None):
    """REQ-1610: longest file first into the lightest of n shards; a file without a recorded duration weighs FILE_DEFAULT_S, so no record means a balance by file count."""
    durations = durations or {}
    bins = [[0.0, []] for _ in range(n)]
    for f in sorted(files, key=lambda p: (-durations.get(p, FILE_DEFAULT_S), p)):
        lightest = min(bins, key=lambda b: b[0])
        lightest[0] += durations.get(f, FILE_DEFAULT_S)
        lightest[1].append(f)
    return [(b[0], sorted(b[1])) for b in bins]


def plan_shards(files, durations=None, cap_s=SHARD_CAP_S):
    """REQ-1610: the fewest shards in which none is estimated over cap_s (a single file longer than the cap gets a shard of its own)."""
    files = list(files)
    for n in range(1, len(files) + 1):
        plan = balanced_shards(files, n, durations)
        if all(w <= cap_s or len(fs) <= 1 for w, fs in plan):
            return [fs for _, fs in plan if fs]
    return [files] if files else []


def balanced_shard(files, i, n, durations=None):
    return balanced_shards(files, n, durations)[i - 1][1]


NODE_FILE_S = {"frontend": 9.0}
SUITE_SHARD_CAP_S = {"frontend": 600}


def unrecorded_cost(suite, durations):
    return SUITE_SHARD_CAP_S.get(suite, NODE_FILE_S.get(suite, FILE_DEFAULT_S)) if durations else NODE_FILE_S.get(suite, FILE_DEFAULT_S)


def with_unrecorded(recorded, suite_paths):
    if not recorded:
        return {}
    out = dict(recorded)
    for suite, paths in suite_paths.items():
        out.update({p: unrecorded_cost(suite, recorded) for p in paths if p not in recorded})
    return out


def file_costs(suite, paths, durations=None):
    return {p: (durations or {}).get(p, unrecorded_cost(suite, durations)) for p in paths}


def shard_plan(suite, paths, i, n, durations=None):
    costs = file_costs(suite, paths, durations)
    mine = balanced_shard(paths, i, n, costs)
    return mine, sum(costs[f] for f in mine)


def suite_shard_count(suite, paths, durations=None):
    return max(1, len(plan_shards(paths, file_costs(suite, paths, durations), SUITE_SHARD_CAP_S.get(suite, SHARD_CAP_S))))


BROWSER_SUITES = ("frontend", "shell")
TIMED_ASSERT = re.compile(r"waitFor\(\{ timeout: 1000 \}\)|assert[^;\n]*\b\w*(?:ms|Ms|MS)\b[^;\n]*[<>]|\b\w*(?:ms|Ms|MS)\b\s*<=?\s*[\w.]+\s*\*")
TIMED_IMPORT = re.compile(r"""^import\s+['"](\./[^'"]+\.test\.mjs)['"]""", re.M)
ELAPSED_VAR = re.compile(r"\b(\w+)\s*=\s*(?:performance|Date)\.now\(\)\s*-")


def asserts_elapsed(src):
    return bool(TIMED_ASSERT.search(src)) or any(re.search(r"assert[^;\n]*\b%s\b\s*<" % re.escape(n), src) for n in set(ELAPSED_VAR.findall(src)))


def cpu_quota(path="/sys/fs/cgroup/cpu.max"):
    cpus = len(os.sched_getaffinity(0)) if hasattr(os, "sched_getaffinity") else (os.cpu_count() or 1)
    try:
        with open(path, encoding="utf-8") as f:
            quota, period = f.read().split()[:2]
        return max(1, min(cpus, int(quota) // int(period)))
    except (OSError, ValueError):
        return cpus


def browser_cmd(cmd, cpus):
    return [("--test-concurrency=%d" % max(1, min(BROWSER_FILE_CONCURRENCY, cpus))) if a.startswith("--test-concurrency=") else a for a in cmd]


def timed_files(root, files):
    """A file that asserts on elapsed time (or only imports one that does) runs alone: three browser files at once starve it (REQ-806, REQ-1257)."""
    def text(path):
        try:
            with open(os.path.join(root, path), encoding="utf-8") as f:
                return f.read()
        except OSError:
            return ""
    out = []
    for f in files:
        src = text(f)
        if asserts_elapsed(src) or any(asserts_elapsed(text(os.path.join(os.path.dirname(f), m))) for m in TIMED_IMPORT.findall(src)):
            out.append(f)
    return out


SUITE_SETUP_S = {"frontend": 150}


def shard_timeout(estimate_s, suite=""):
    return max(TEST_TIMEOUT + 600, SUITE_SETUP_S.get(suite, 0) + int(2 * estimate_s))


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


def preflight(suite, shard, paths, files_globs="", bundled=False):  # paths None: static refusals only
    """REQ-1471: everything that can be known before a run is created. Returns the shard's files; raises ValueError with one clear
    message for a suite serverless cannot run, a --files filter that matches nothing, or an empty shard."""
    refusal = node_refusal(suite, which=lambda name: name, bundled=bundled)  # the submitter cannot see the image: only the static refusals apply
    if refusal:
        raise ValueError("REFUSED " + refusal)
    if paths is None:
        return []
    refusal = deps_refusal(suite, paths, bundled)
    if refusal:
        raise ValueError("REFUSED " + refusal)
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
        return "%d failing: %s%s" % (len(junit_bad), " | ".join(junit_bad[:5]), " +%d more" % (len(junit_bad) - 5) if len(junit_bad) > 5 else "")
    for line in out.splitlines():
        if re.search(r"\b(FAILED|ERROR|Error|Traceback|not ok|MODULE_NOT_FOUND)\b", line):
            return line.strip()[:300]
    return (out.strip().splitlines() or ["no output"])[-1][:300]


def node_failures(out):
    """REQ-1616: failing test names from node --test output: the spec reporter's 'failing tests' section, else TAP 'not ok' lines."""
    lines = re.sub(r"\x1b\[[0-9;]*m", "", out).splitlines()
    if "\u2716 failing tests:" in lines:
        bad, where = [], ""
        for line in lines[lines.index("\u2716 failing tests:") + 1:]:
            m = re.match(r"test at (\S+?)(?::\d+)?$", line)
            if m:
                where = m.group(1)
            m = re.match(r"\u2716 (.+?)(?: \([\d.]+m?s\))?$", line)
            if m:
                bad.append(("%s %s" % (where, m.group(1))).strip())
                where = ""
        return bad
    return [m.group(1) for m in (re.match(r"\s*not ok \d+ - (.+?)(?: # .*)?$", l) for l in lines) if m]


def junit_failures(path):
    """(tests, failing test ids) from a junit xml file; ([0, []]) when pytest died before writing it."""
    try:
        root = ET.parse(path).getroot()
    except (OSError, ET.ParseError):
        return 0, []
    cases = list(root.iter("testcase"))
    bad = ["%s::%s" % (c.get("classname", ""), c.get("name", "")) for c in cases if c.find("failure") is not None or c.find("error") is not None]
    return len(cases), bad


def failing_from_output(out):
    seen = []
    for line in out.splitlines():
        m = re.match(r"^(?:FAILED|ERROR)\s+(\S+::\S+)", line) or re.match(r"^(\S+::\S+)\s+(?:FAILED|ERROR)\b", line)
        if m and m.group(1) not in seen:
            seen.append(m.group(1))
    return seen


def summarize(code, out, junit_path=None):
    """The text a failed (or finished) run must surface: exit status, counts, failing tests, last TAIL_LINES lines."""
    why = "rc=%d" % code
    if code < 0:
        try:
            why += " (%s)" % signal.Signals(-code).name
        except ValueError:
            pass
    ran, bad = junit_failures(junit_path) if junit_path else (0, node_failures(out))
    if junit_path and not bad:
        bad = failing_from_output(out)
    lines = ["SUMMARY %s counts=%s junit_tests=%d junit_failing=%d" % (why, counts_from(out), ran, len(bad))]
    lines += ["FAILING " + b for b in bad[:100]]
    lines += ["--- last %d lines of pytest output ---" % TAIL_LINES] + out.splitlines()[-TAIL_LINES:]
    return "\n".join(lines)


def test_host_env(env, own_ip=None):
    """REQ-1124: serverless refuses TCP to the loopback literal; tests bind INSPIRE_TEST_HOST, so export the job's own IPv4 (never override a set one)."""
    env.pop("FORCE_COLOR", None)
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


def pre_314_env(env, version=None, python=None):
    if env.get("INSPIRE_PRE_314_PYTHON") or (version or sys.version_info) >= (3, 14):
        return env
    return dict(env, INSPIRE_PRE_314_PYTHON=python or sys.executable)


PROGRESS_EVERY_S, PROGRESS_LINES = 20, 400


def live_test_files(proc="/proc"):
    found = []
    for pid in os.listdir(proc):
        try:
            with open(os.path.join(proc, pid, "cmdline"), "rb") as f:
                args = f.read().decode(errors="replace").split("\0")
        except OSError:
            continue
        files = [a for a in args if a.endswith((".test.mjs", ".test.js"))]
        if len(files) == 1:
            found.append(files[0])
    return sorted(found)


def write_progress(path, lines, live=None):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    live = live_test_files() if live is None else live
    with open(path, "w") as f:
        f.write("%s LIVE %s\n%s" % (time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), " ".join(live) or "none", "".join(lines[-PROGRESS_LINES:])))


def progress_path(snapshot, sha, suite, i, n):
    return os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(snapshot))), "progress", "%s_%s_%d-%d.log" % (sha[:10], suite, i, n)) if snapshot.startswith("/Workspace/") else None


def credit_live(shares, live, cwd, root, step_s=PROGRESS_EVERY_S):
    for f in live:
        k = os.path.relpath(os.path.join(cwd, f), root)
        shares[k] = shares.get(k, 0.0) + step_s / len(live)
    return shares


def write_shares(path, shares, files, floor_s=1.0):
    with open(path, "w") as f:
        json.dump({k: round(max(floor_s, shares.get(k, 0.0)), 1) for k in sorted(files)}, f, indent=0, sort_keys=True)


def run(cmd, cwd, env=None, progress=None, shares=None, root=None, files=()):
    with tempfile.TemporaryFile() as sink:
        p = subprocess.Popen(cmd, cwd=cwd, env=env, stdout=sink, stderr=subprocess.STDOUT, start_new_session=True)
        done = threading.Event()

        def tick():
            while not done.wait(PROGRESS_EVERY_S):
                live = live_test_files()
                write_progress(progress, os.pread(sink.fileno(), 1 << 20, max(0, os.fstat(sink.fileno()).st_size - (1 << 20))).decode("utf-8", "replace").splitlines(True), live)
                if shares is not None:
                    write_shares(progress + ".durations.json", credit_live(shares, live, cwd, root), files)

        if progress:
            threading.Thread(target=tick, daemon=True).start()
        code = p.wait()
        done.set()
        try:
            os.killpg(p.pid, signal.SIGKILL)
        except OSError:
            pass
        sink.seek(0)
        out = sink.read().decode("utf-8", "replace").replace("\r\n", "\n")
        if progress:
            write_progress(progress, out.splitlines(True))
        return code, out


GIT_SHIP = ".ci_git"


def init_git(root):
    """REQ-1460: the snapshot is a tarball without .git, so tests that run `git ls-files` exit 128. Index the extracted tree.
    REQ-RC-CI: the submitter ships the commit graph and tags (GIT_SHIP) so rc_status proof checks run on real history."""
    ship = os.path.join(root, GIT_SHIP)
    steps = [["git", "init", "-q"]]
    if os.path.isdir(ship):
        with open(os.path.join(ship, "refs")) as f:
            refs = [ln.split() for ln in f if ln.strip()]
        steps += [["sh", "-c", "git unpack-objects -q < %s/commits.pack" % GIT_SHIP]]
        steps += [["git", "update-ref", ref, sha] for ref, sha in refs]
        steps += [["git", "add", "-A", "--", ".", ":!" + GIT_SHIP], ["git", "write-tree"]]
    else:
        steps += [["git", "add", "-A"], ["git", "-c", "user.name=ci", "-c", "user.email=ci@localhost", "commit", "-q", "--no-verify", "-m", "snapshot"]]
    for cmd in steps:
        code, out = run(cmd, root)
        if code:
            print("git setup failed: " + out[-500:])
            return False
    if os.path.isdir(ship):
        shutil.rmtree(ship)
    return True


WHEEL_BUNDLE = "wheels-x86_64-aarch64"


def install_deps(snapshot, work, root, runner=None):
    runner = runner or run
    manifest_path = os.path.join(os.path.dirname(snapshot), WHEEL_BUNDLE, "manifest.json")
    if not os.path.exists(manifest_path):
        return runner([sys.executable, "-m", "pip", "install", "-q"] + PIP_DEPS, root)
    with open(manifest_path) as f:
        bundle = join_parts(json.load(f), os.path.dirname(manifest_path), os.path.join(work, "wheels.tgz"))
    out = os.path.join(work, "wheels")
    with tarfile.open(bundle) as tf:
        tf.extractall(out, **({"filter": "data"} if hasattr(tarfile, "data_filter") else {}))
    return runner([sys.executable, "-m", "pip", "install", "-q", "--no-index", "--find-links", out] + PIP_DEPS, root)


def needs_spark(root, files):
    return [f for f in files if "spark_session" in open(os.path.join(root, f), encoding="utf-8", errors="replace").read()]


def run_in_notebook(files, root, junit, spark):
    import contextlib
    import importlib
    import io

    importlib.invalidate_caches()
    import pytest

    pytest.ci_spark = spark
    buf, cwd = io.StringIO(), os.getcwd()
    sys.path.insert(0, root)
    os.chdir(root)
    try:
        with contextlib.redirect_stdout(buf), contextlib.redirect_stderr(buf):
            code = int(pytest.main(["-p", "no:cacheprovider", "--color=no", "-v", "-rfE", "--timeout=%d" % TEST_TIMEOUT, "--junitxml=" + junit] + files))
    finally:
        os.chdir(cwd)
        sys.path.remove(root)
    return code, buf.getvalue()


def main(sha, suite, shard, files_globs, snapshot, deps="", collect_only="", spark=None):
    nb_code, nb_out, nb_junit = 0, "", ""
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
    deps = pick_deps(deps) if deps else ""
    node_env = install_bundle(deps, root, work, os.path.join(work, "tools")) if deps else None
    if node_env:
        print("deps bundle %s installed" % deps)
        print(require_node(node_env))
    refusal = node_refusal(suite, (lambda name: shutil.which(name, path=node_env["PATH"])) if node_env else shutil.which, bool(node_env))
    if refusal:
        raise RuntimeError("REFUSED " + refusal)
    backend = os.path.join(root, "app", "backend")
    seen = [f for f in ("package.json", "node_modules/") if os.path.exists(os.path.join(backend, f))]
    refusal = deps_refusal(suite, ["app/backend/" + f for f in seen], bool(node_env))
    if refusal:
        raise RuntimeError("REFUSED " + refusal)
    use = suite
    found = collect(root, use, files_globs)
    mine = shard_plan(use, found, i, n, load_durations(root))[0]
    print("suite %s shard %d/%d: %d files" % (use, i, n, len(mine)))
    if not mine:
        raise RuntimeError("no test files selected: suite %s shard %d/%d files=%r" % (use, i, n, files_globs))
    progress = progress_path(snapshot, sha, use, i, n)
    print("PROGRESS %s" % (progress or "none"))
    if use in PY_SUITES:
        code, out = install_deps(snapshot, work, root)
        print(out[-2000:] if code else "deps ok")
        sys.path.insert(0, os.path.join(root, "app", "agent", "tests"))
        import _pgimpl
        if _pgimpl.needs_python_impl(os.environ):
            os.environ["PSYCOPG_IMPL"] = "python"
        pcode, pout, psig = import_probe(root, "psycopg")
        print("PROBE import psycopg: rc=%d signal=%s impl=%s python=%s libc=%s\n%s" % (pcode, psig or "none", os.environ.get("PSYCOPG_IMPL", "default"),
              sys.version.split()[0], platform.libc_ver(), pout[-1500:]))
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
        in_nb = needs_spark(root, mine) if spark is not None and not collect_only else []
        nb_junit = os.path.join(work, "junit_spark.xml")
        if in_nb:
            nb_code, nb_out = run_in_notebook(in_nb, root, nb_junit, spark)
            mine = [f for f in mine if f not in in_nb]
        env = pre_314_env(test_host_env(dict(node_env or os.environ, PYTHONFAULTHANDLER="1", PYTHONUNBUFFERED="1")))
        code, out = 0, ""
        for attempt in (1, 2) if mine else ():
            mode = ["--collect-only", "-q"] if collect_only else ["-v", "-rfE", "--timeout=%d" % TEST_TIMEOUT, "--junitxml=" + junit]
            code, out = run([sys.executable, "-X", "faulthandler", "-m", "pytest", "-p", "no:cacheprovider", "--color=no"] + mode + mine, root, env, progress)
            # the abort is intermittent (a child probe can import psycopg fine while the pytest process aborts): on a signal death, drop the psycopg files once
            if code >= 0 or attempt == 2 or dropped:
                break
            if _pgimpl.needs_python_impl(env, probe=lambda _env: code):
                env["PSYCOPG_IMPL"] = "python"
                print("RETRY with PSYCOPG_IMPL=python: pytest died on a signal (rc=%d)" % code)
                continue
            mine, dropped = drop_mentioning(root, mine, "psycopg")
            if not dropped or not mine:
                break
            print("SKIPPED %d files: pytest died on a signal (rc=%d) importing psycopg: %s" % (len(dropped), code, ", ".join(dropped)))
            detail = "pytest died on signal rc=%d" % code
    else:
        sub, pre, cmd = NODE_CMD[use]
        if use in BROWSER_SUITES:
            cpus = cpu_quota()
            cmd = browser_cmd(cmd, cpus)
            print("cpu quota %d: %s" % (cpus, cmd[2]))
        cwd = os.path.join(root, sub)
        env = test_host_env(node_env or dict(os.environ))
        code, out = run(list(pre), cwd, env) if pre else (0, "")
        if code:
            raise RuntimeError("suite %s: %s failed (rc=%d)\n%s" % (use, " ".join(pre), code, out[-4000:]))
        timed = timed_files(root, mine) if use in BROWSER_SUITES else []
        rel = lambda fs: [os.path.relpath(os.path.join(root, f), cwd) for f in fs]  # noqa: E731
        shares = {} if progress else None
        code, out = run(list(cmd) + rel([f for f in mine if f not in timed]), cwd, env, progress, shares, root, mine) if len(timed) < len(mine) else (0, "")
        if timed:
            alone = [a for a in cmd if not a.startswith("--test-concurrency=")] + ["--test-concurrency=1"]
            tcode, tout = run(alone + rel(timed), cwd, env, progress, shares, root, mine)
            code, out = code or tcode, out + "\n" + tout
    if use in PY_SUITES and not collect_only:
        code, out = code or nb_code, nb_out + out
        junit = junit if os.path.exists(junit) else nb_junit
    text = summarize(code, out, junit if use in PY_SUITES and not collect_only else None)
    if collect_only:
        ids = sorted(line for line in out.splitlines() if "::" in line)
        text = "COLLECTED %d sha256=%s dropped=%s\n%s" % (len(ids), hashlib.sha256("\n".join(ids).encode()).hexdigest(), ",".join(dropped) or "none", text)
    print(text)
    print("RESULT suite=%s shard=%d/%d sha=%s rc=%d counts=%s" % (use, i, n, sha, code, counts_from(out)))
    err = dropped_error(dropped, "psycopg", detail, False) if use in PY_SUITES else None
    if err and not code:
        raise RuntimeError(err + "\n" + text[-4000:])
    if code:
        # the run's error field is the only text the Jobs API returns for a failed notebook task: put the tail in it
        bad = junit_failures(junit)[1] if use in PY_SUITES else node_failures(out)
        raise RuntimeError("suite %s shard %d/%d failed (rc=%d): %s\n%s" % (use, i, n, code, first_failing_line(out, bad), text[-8000:]))
    return text


if __name__ == "__main__" and "dbutils" in globals():
    _get = dbutils.widgets.get  # noqa: F821
    dbutils.widgets.text("sha", ""); dbutils.widgets.text("suite", "py"); dbutils.widgets.text("shard", "1/1")  # noqa: F821,E702
    dbutils.widgets.text("files", ""); dbutils.widgets.text("snapshot", ""); dbutils.widgets.text("deps", ""); dbutils.widgets.text("collect", "")  # noqa: F821,E702
    try:
        dbutils.notebook.exit(main(_get("sha"), _get("suite"), _get("shard"), _get("files"), _get("snapshot"), _get("deps"), _get("collect"), globals().get("spark"))[-4000:])  # noqa: F821
    except SystemExit as e:  # REQ-1471: a bare "SystemExit: 1" names nothing; say which suite and shard exited
        raise RuntimeError("suite %s shard %s exited with SystemExit(%s) outside the test run" % (_get("suite"), _get("shard"), e.code)) from None  # noqa: F821
