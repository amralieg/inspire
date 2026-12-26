# Databricks notebook source
import base64, json, os, re, subprocess, sys, tarfile, tempfile, urllib.request, zipfile

dbutils.widgets.text("reqs", "")
dbutils.widgets.text("base", "scratch/c157-rc2")
dbutils.widgets.text("repo", "amralieg/inspire")
dbutils.widgets.text("model", "gpt-5.6-sol")
dbutils.widgets.text("timeout_s", "1500")
dbutils.widgets.text("probe", "0")
REQS = [r.strip() for r in dbutils.widgets.get("reqs").split(",") if r.strip()]
BASE, REPO, MODEL = dbutils.widgets.get("base"), dbutils.widgets.get("repo"), dbutils.widgets.get("model")
TIMEOUT = int(dbutils.widgets.get("timeout_s"))
GENIE_V, CLI_V = "0.2.1", "1.22.1"
ctx = dbutils.notebook.entry_point.getDbutils().notebook().getContext()
HOST, TOKEN = ctx.apiUrl().get().rstrip("/"), ctx.apiToken().get()
GH = dbutils.secrets.get("semunity", "github_token")
AUTH = ["-c", "http.extraheader=Authorization: Basic " + base64.b64encode(f"x-access-token:{GH}".encode()).decode()]
URL = f"https://github.com/{REPO}.git"
ROOT = tempfile.mkdtemp(prefix="c161gn_", dir=os.path.expanduser("~"))
MACHINE = {"x86_64": "x86_64", "aarch64": "aarch64"}[os.uname().machine]

def sh(cmd, cwd=None, env=None, timeout=900, check=False):
    try:
        p = subprocess.run(cmd, cwd=cwd, env=env, capture_output=True, text=True, timeout=timeout, stdin=subprocess.DEVNULL)
    except subprocess.TimeoutExpired as e:
        p = subprocess.CompletedProcess(cmd, -9, (e.stdout or b"").decode() if isinstance(e.stdout, bytes) else (e.stdout or ""), "TIMEOUT " + ((e.stderr or b"").decode() if isinstance(e.stderr, bytes) else (e.stderr or "")))
    out = (p.stdout or "") + (p.stderr or "")
    for s in (GH, TOKEN):
        out = out.replace(s, "<redacted>")
    if check and p.returncode:
        raise RuntimeError(out[-1500:])
    return p.returncode, out

def fetch(url, dest):
    req = urllib.request.Request(url, headers={"Authorization": f"Bearer {GH}"} if "api.github.com" in url else {})
    with urllib.request.urlopen(req, timeout=120) as r, open(dest, "wb") as f:
        f.write(r.read())

def config_toml(host, model):
    auth = "printf '{\\\"access_token\\\":\\\"%s\\\",\\\"token_type\\\":\\\"Bearer\\\"}' \\\"$DATABRICKS_TOKEN\\\""
    return (f'model_provider = "databricks"\nmodel = "{model}"\nweb_search = "disabled"\n\n[features]\nshell_snapshot = false\n\n[model_providers.databricks]\n'
            f'name = "Unity Gateway"\nbase_url = "{host}/ai-gateway/codex/v1"\nwire_api = "responses"\n'
            f'request_max_retries = 4\nstream_max_retries = 4\n\n[model_providers.databricks.auth]\n'
            f'command = "sh"\nargs = ["-c", "{auth}"]\ntimeout_ms = 60000\nrefresh_interval_ms = 900000\n')

def install():
    target = f"{MACHINE}-unknown-linux-musl"
    tgz = os.path.join(ROOT, "genie.tgz")
    fetch(f"https://github.com/databricks/genie-code-cli/releases/download/v{GENIE_V}/genie-package-{target}.tar.gz", tgz)
    with tarfile.open(tgz) as tf:
        tf.extractall(os.path.join(ROOT, "pkg"))
    genie = next(os.path.join(d, "genie") for d, _s, fs in os.walk(os.path.join(ROOT, "pkg")) if "genie" in fs and d.endswith("bin"))
    arch = {"x86_64": "amd64", "aarch64": "arm64"}[MACHINE]
    z = os.path.join(ROOT, "cli.zip")
    fetch(f"https://github.com/databricks/cli/releases/download/v{CLI_V}/databricks_cli_{CLI_V}_linux_{arch}.zip", z)
    with zipfile.ZipFile(z) as zf:
        zf.extractall(os.path.join(ROOT, "cli"))
    os.chmod(os.path.join(ROOT, "cli", "databricks"), 0o755)
    home = os.path.join(ROOT, "home")
    os.makedirs(home, exist_ok=True)
    with open(os.path.join(home, "config.toml"), "w") as f:
        f.write(config_toml(HOST, MODEL))
    return genie

def env():
    e = {k: v for k, v in os.environ.items() if not k.startswith("DATABRICKS_")}
    e.update({"GENIE_HOME": os.path.join(ROOT, "home"), "DATABRICKS_HOST": HOST, "DATABRICKS_TOKEN": TOKEN,
              "PATH": os.path.join(ROOT, "cli") + ":" + os.environ["PATH"], "HOME": ROOT, "SHELL": "/bin/bash"})
    return e

def git(args, cwd, auth=False, **kw):
    return sh(["git"] + (AUTH if auth else []) + args, cwd=cwd, **kw)

def clone(path):
    git(["clone", "--depth", "1", "--branch", BASE, URL, path], ROOT, auth=True, check=True)
    git(["config", "gc.auto", "0"], path)
    git(["config", "user.email", "no-reply@databricks.com"], path)
    git(["config", "user.name", "Genie c161"], path)

def row_text(work, req):
    with open(os.path.join(work, "app/docs/requirements/ledger.md"), encoding="utf-8") as f:
        for line in f:
            if line.startswith(f"| {req} |"):
                return line.strip()[:3500]
    return ""

def changed(work):
    _, a = git(["diff", "--name-only"], work)
    _, b = git(["ls-files", "--others", "--exclude-standard"], work)
    return [x for x in (a + b).split("\n") if x.strip()]

def is_test(p):
    return "/tests/" in p or os.path.basename(p).startswith("test_") or p.endswith("_test.py")

def pytest(work, tests):
    return sh([sys.executable, "-m", "pytest", "-x", "-q", "-p", "no:cacheprovider"] + tests, cwd=work, env=env(), timeout=900)

def parse_rows(text, reqs):
    out = {}
    for ln in text.splitlines():
        parts = [x.strip() for x in ln.split("|", 2)]
        key = parts[0].strip("`*- ")
        if len(parts) == 3 and key in reqs and re.fullmatch(r"[A-Z_-]+", parts[1].strip("`* ")):
            out[key] = (parts[1].strip("`* "), parts[2][:300])
    return out

def brief(reqs, texts):
    rows = "\n".join(f"- {r}: {t}" for r, t in zip(reqs, texts))
    return (
        'MISSION D-G54-5 (Amr verbatim): "pause all semunity none genien agents work except for coordnator for now, focus on inspire golden RC, '
        'I want all remaining budget to be on inspire, you are approved toll $29700, You must get inspire all done within this budget, this is your new mission".\n'
        f"Work in this repo checkout (rc2). Rows to resolve:\n{rows}\n"
        "Per row decide: ALREADY_FIXED (the code already does it; add no code), FIXED (fix on rc2 plus ONE shared fail-first pytest file under app/agent/tests/unit/ "
        "named c161_genie_<first-REQ-lowercase-no-dash>_test.py that FAILS on current code and PASSES after your fix), UI-JUDGEMENT (needs a human to judge a screen), "
        "OUT (decision id, superseding REQ, or why it cannot be tested), or BLOCKED. Fail-first test required, never edit an existing assertion or existing test, "
        "no comments or docstrings, no new doc files, touch only files the fix needs. Do not run git commit or push. "
        "Final message: one line per row exactly `<REQ>|<STATUS>|<one-line evidence>`.")

def main():
    genie = install()
    work = os.path.join(ROOT, "work")
    clone(work)
    texts = [row_text(work, r) for r in REQS]
    last = os.path.join(ROOT, "last.txt")
    rc, out = sh([genie, "exec", "--skip-git-repo-check", "--ephemeral", "-s", "danger-full-access", "--json", "-C", work, "-o", last,
                  brief(REQS, texts)], env=env(), timeout=TIMEOUT)
    final = open(last).read() if os.path.exists(last) else ""
    if dbutils.widgets.get("probe") == "1":
        return {"reqs": REQS, "genie_rc": rc, "out_tail": out[-1500:], "out_head": out[:1500], "texts": [t[:80] for t in texts]}
    lines = parse_rows(final, REQS)
    files = changed(work)
    res = {"reqs": REQS, "genie_rc": rc, "files": files, "rows": {r: {"status": lines.get(r, ("BLOCKED", "no result line"))[0],
           "evidence": lines.get(r, ("", final[-200:] if final else out[-200:]))[1]} for r in REQS}}
    if not files:
        return res
    tests = [f for f in files if is_test(f)]
    srcs = [f for f in files if not is_test(f)]
    bad = [f for f in files if f.startswith(".") or "ledger_private" in f or f.endswith((".toml", ".cfg")) and "app/" not in f]
    _, dl = git(["diff", "-U0"], work)
    removed = [l for l in dl.splitlines() if l.startswith("-") and not l.startswith("---")]
    tracked_tests = [f for f in tests if os.path.exists(os.path.join(work, f)) and git(["ls-files", "--error-unmatch", f], work)[0] == 0]
    if bad or tracked_tests or any(l.strip() in ("-",) or l.startswith("-") for l in removed if False):
        res["verdict"] = f"BLOCKED: unexpected files {bad or tracked_tests}"
        return res
    if not tests or not srcs:
        res["verdict"] = f"BLOCKED: need a new test and a source change, got tests={tests} srcs={srcs}"
        return res
    prc, pout = pytest(work, tests)
    res["pass_rc"], res["pass_tail"] = prc, pout[-400:]
    git(["stash", "push", "-u", "--"] + srcs, work, check=True)
    frc, fout = pytest(work, tests)
    git(["stash", "pop"], work, check=True)
    res["fail_rc"], res["fail_tail"] = frc, fout[-400:]
    if prc != 0 or frc == 0:
        res["verdict"] = "BLOCKED: test did not pass on head and fail on rc2"
        return res
    branch = f"scratch/genie-c162-{REQS[0]}"
    git(["checkout", "-b", branch], work, check=True)
    git(["add", "--"] + files, work, check=True)
    msg = f"agent: Genie fixes {', '.join(REQS)}\n\nCo-authored-by: Isaac <no-reply@databricks.com>"
    git(["commit", "-m", msg], work, check=True)
    _, sha = git(["rev-parse", "HEAD"], work)
    prc2, pushout = git(["push", URL, f"HEAD:refs/heads/{branch}"], work, auth=True)
    res.update({"branch": branch, "sha": sha.strip(), "push_rc": prc2, "verdict": "FIXED" if prc2 == 0 else "BLOCKED: push " + pushout[-200:]})
    return res

try:
    result = main()
except Exception as e:
    result = {"reqs": REQS, "error": str(e)[-800:]}
dbutils.notebook.exit(json.dumps(result)[:200000])
