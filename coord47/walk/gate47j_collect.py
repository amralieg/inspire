#!/usr/bin/env python3
"""gate47j helper. modes: seed <dir> | walks <dir> <runids> | find <dir> | require ... | collect <name> <run_id> <out> <dir> [--profile P]: wait for the run, write <dir>/<name>.rows.json (all rows of out/results.json or out/*/results.json); exit 1 if the run is not SUCCESS, no rows, or any row has rag other than PASS.
require <dir> <name>:<id-prefix>...: every prefix must match at least one row of <name> and all matches must be PASS. Thresholds are never relaxed here."""
import json, os, re, subprocess, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); PY = os.environ.get("PY", "/usr/bin/python3.12")
APPURL = os.environ.get("GATE_APPURL", "")   # derived by gate47j.sh from `databricks apps get`; empty = refuse
WALKS = {"suite", "runs", "docs", "c06", "match", "c12"}

def db(p, *a):
    return subprocess.check_output(["databricks", *a, "-p", p], text=True)

def rows_of(p, out):
    try:
        return json.loads(db(p, "workspace", "export", out + "/results.json", "--format", "AUTO"))["rows"]
    except Exception:
        rows = []
        for o in json.loads(db(p, "workspace", "list", out, "-o", "json") or "[]"):
            if o.get("object_type") == "DIRECTORY" and os.path.basename(o["path"]) != "_scripts":   # _scripts = the walk's per-run script copy, not a result folder
                try:
                    rows += json.loads(db(p, "workspace", "export", o["path"] + "/results.json", "--format", "AUTO"))["rows"]
                except Exception:   # a subfolder without readable results.json is a missing result = red
                    rows.append({"id": "UNREADABLE:" + o["path"], "rag": "ERROR"})
        return rows

def bad(r):
    if str(r.get("id", "")).startswith("N02_openrun") and "deep-link" in str(r.get("detail", "")): return True   # N02 passed without the Open run UI path
    return str(r.get("rag", "")) != "PASS"   # AMBER, NOT-RUN, SKIP, ERROR and empty all fail

def submit(script, label, args, d, p, sub="", timeout=None):
    """submit_walk.py --no-wait; returns (run_id, out)."""
    if not APPURL.startswith("https://"): sys.exit("REFUSE: GATE_APPURL is empty")
    o = subprocess.run([PY, "-I", "submit_walk.py", script, "--app", APPURL, "--label", label, "--no-wait", *(["--timeout", str(timeout)] if timeout else []), "--", *args], cwd=os.path.join(HERE, sub), capture_output=True, text=True)
    open(f"{d}/{label}.submit", "w").write(o.stdout + o.stderr)
    m = re.search(r"SUBMITTED (\{.*\})", o.stdout)
    if not m:
        sys.exit("no SUBMITTED line from submit_walk.py: " + o.stderr[-200:])
    j = json.loads(m.group(1)); return str(j["run_id"]), j["out"]

def wait(p, run):
    end = time.time() + float(os.environ.get("GATE_WAIT_TIMEOUT", "5400"))
    while True:
        if time.time() > end: sys.exit(f"TIMEOUT: run {run} still not terminated after GATE_WAIT_TIMEOUT s")
        s = json.loads(db(p, "jobs", "get-run", run, "-o", "json"))["state"]
        if s.get("life_cycle_state") in ("TERMINATED", "SKIPPED", "INTERNAL_ERROR"): return s
        time.sleep(float(os.environ.get("GATE_POLL", "30")))

def main():
    p = sys.argv[sys.argv.index("--profile") + 1] if "--profile" in sys.argv else "my-uae"
    if sys.argv[1] == "seed":  # seed <dir>: Discover run + a finished own run plan via upg_seed.mjs, then a held running plan; write <dir>/seed.env
        d = sys.argv[2]; run, out = submit("upg_seed.mjs", "gate_seed", ["--phase", "discover"], d, p); done = submit("upg_seed.mjs", "gate_seed_done", ["--phase", "plan", "--name", "done"], d, p)
        if wait(p, run).get("result_state") != "SUCCESS": sys.exit("seed submit run failed")
        res = json.loads(db(p, "workspace", "export", out + "/seed_discover.json", "--format", "AUTO"))
        body = res.get("body") if isinstance(res.get("body"), dict) else {}   # the /api/run answer, as upgrade_test.py reads it
        sess, drun = res.get("session"), body.get("run_id") or body.get("runId")
        if res.get("status") != 200 or not sess or not drun: sys.exit("seed response is not a 200 with session and body.run_id: " + json.dumps(res)[:200])
        if wait(p, str(drun)).get("result_state") != "SUCCESS": sys.exit(f"seed Discover run {drun} did not succeed")
        app = build_app(p, d, sess)   # D-C63-9: c06/c12 walk an App built on this fresh session (the run4 seed: discover, inventory, build)
        pid = plan_of(p, done)   # REQ-668 gaterc: the Runs page lists only the walk SP's own plans, so RUNS_RUN is a finished plan it launched, not a job run id
        held = plan_of(p, submit("upg_seed.mjs", "gate_seed_held", ["--phase", "plan", "--name", "held"], d, p), finish=False)   # launched last, still running in the runs walk (RUN-1, RUN-2 409, RUN-4); `walks` cancels it
        open(f"{d}/seed.env", "w").write("".join(f"export {k}={sess}\n" for k in ("SUITE_SESSION", "C12_SESSION", "C06_SESSION", "DOCS_SESSION")) + f"export RUNS_RUN={pid}\nexport RUNS_OWN={held}\nexport C06_APP={app['url']}\nexport C12_USECASE='{app['mvp']}'\n")
        print("seed session", sess, "run", drun, "plans", pid, held); return
    if sys.argv[1] == "walks":  # walks <dir> <runids file>: collect every walk of rc46_walks.sh (all must be green)
        d, rc, seen = sys.argv[2], 0, []
        for line in open(sys.argv[3]):
            n, _, rest = line.strip().partition(" ")
            m = re.search(r'"run_id": (\d+)', rest) or re.search(r"run (\d+)", rest); o = re.search(r'"out": "([^"]+)"', rest) or re.search(r"results (/Workspace/\S+)", rest)
            if not (n and m and o): print("unparsable runids line:", line.strip()[:120]); rc = 1; continue
            seen.append(n); rc |= collect(n, m.group(1), o.group(1), d, p)
        if sorted(seen) != sorted(WALKS):  # exactly the six walks, each once
            print("walks mismatch: got", sorted(seen), "need", sorted(WALKS)); rc = 1
        held = re.search(r"RUNS_OWN=(\S+)", open(f"{d}/seed.env").read()) if os.path.exists(f"{d}/seed.env") else None
        if held: r, _ = submit("upg_seed.mjs", "gate_release", ["--phase", "cancel", "--plan", held.group(1)], d, p); print("released held plan", held.group(1), "cancel job", r, wait(p, r).get("result_state"))
        sys.exit(rc)
    if sys.argv[1] == "find":  # find <dir>: the Find walk (find_walk.mjs --phase start --kind find --cell desktop:light)
        run, out = submit("find_walk.mjs", "gate_find", ["--phase", "start", "--kind", "find", "--cell", "desktop:light"], sys.argv[2], p)
        sys.exit(collect("find", run, out, sys.argv[2], p))
    if sys.argv[1] == "require":
        d, rc = sys.argv[2], 0
        for spec in sys.argv[3:]:
            n, pre = spec.split(":", 1)
            rows = [r for r in json.load(open(f"{d}/{n}.rows.json")) if str(r.get("id", "")).startswith(pre)]
            ok = bool(rows) and not any(bad(r) for r in rows)   # D-C63-9: the same row judgement as `walks` (bad), so qb cannot pass what the collector counts red
            print(("PASS" if ok else "FAIL"), spec, f"{len(rows)} rows", [r.get("id") for r in rows if bad(r)][:5])
            rc |= (not ok)
        sys.exit(rc)
    sys.exit(collect(*sys.argv[2:6], p))

def build_app(p, d, sess):
    """Build one App on the seed session: its first use case through cujc_buildlife_testlane --phase install; returns {mvp, url}."""
    run, out = submit("upg_seed.mjs", "gate_inv", ["--phase", "inventory", "--session", sess], d, p)
    if wait(p, run).get("result_state") != "SUCCESS": sys.exit(f"seed inventory run {run} failed")
    ucs = (json.loads(db(p, "workspace", "export", out + "/seed_inventory.json", "--format", "AUTO")).get("usecases") or {}).get("usecases") or []
    mvp = next((u.get("Name") for u in ucs if u.get("Name") and "'" not in u["Name"]), None)
    if not mvp: sys.exit(f"seed session {sess} has no use case to build")
    run, out = submit("cujc_buildlife_testlane.mjs", "gate_build", ["--phase", "install", "--session", sess, "--mvp", mvp], d, p, "cuj_c", timeout=10800)   # gate5: a slow build (agent retries) passed 60 min; the default 5400 s job limit would end the walk before L02
    if wait(p, run).get("result_state") != "SUCCESS": sys.exit(f"seed build run {run} failed")
    m = next((re.search(r"app=(\S+) ", r.get("detail", "")) for r in rows_of(p, out) if r.get("id") == "L02_card" and r.get("rag") == "PASS"), None)
    url = json.loads(db(p, "apps", "get", m.group(1), "-o", "json")).get("url", "") if m else ""
    if not url.startswith("https://"): sys.exit(f"seed build run {run}: no built App URL (L02_card PASS with app=<name> missing)")
    print("seed built", mvp, "app", url); return {"mvp": mvp, "url": url}

def plan_of(p, sub, finish=True):
    """seed_plan.json of an upg_seed.mjs --phase plan job; the plan counts only with a submitted job (launchPlan); finish=True also waits that job."""
    if wait(p, sub[0]).get("result_state") != "SUCCESS": sys.exit(f"seed plan submit run {sub[0]} failed")
    r = json.loads(db(p, "workspace", "export", sub[1] + "/seed_plan.json", "--format", "AUTO"))
    if not (r.get("id") and r.get("job")): sys.exit("seed plan not launched (no submitted job): " + json.dumps(r)[:200])
    if finish and wait(p, r["job"]).get("result_state") != "SUCCESS": sys.exit(f"seed plan job {r['job']} did not succeed")
    return r["id"]

def collect(name, run, out, d, p):
    s = wait(p, run); tries = [str(t.get("run_id")) for t in json.loads(db(p, "jobs", "get-run", run, "-o", "json")).get("tasks", [])]
    rows = rows_of(p, out); json.dump(rows, open(f"{d}/{name}.rows.json", "w"))
    nb = [r.get("id") for r in rows if bad(r)]   # REQ-668: a retry overwrites results.json and hides the first attempt's reds; max_retries 0 means exactly one attempt
    print(f"{name} run {run} {s.get('result_state')} rows {len(rows)} red {len(nb)} {nb[:5]} attempts {len(tries)} {tries if len(tries) != 1 else ''}")
    return 0 if s.get("result_state") == "SUCCESS" and rows and not nb and len(tries) == 1 else 1

main()
