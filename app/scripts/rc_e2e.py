import base64
import argparse
import concurrent.futures
import json
import pathlib
import re
import os
import subprocess
import sys
import time

ROOT = pathlib.Path(__file__).resolve().parents[2]
SCOPE = ROOT / "app" / "docs" / "requirements" / "rc1_scope.txt"
LIVE = ROOT / "app" / "scripts" / "live_walk"
PROFILES = ("my-aws", "my-gcp", "my-uae", "my-adp")
FULL_E2E = ("journey.mjs", ["--phase", "start", "--tables", "{tables}", "--ttfuc"])
MATCH_E2E = ("journey.mjs", ["--phase", "start", "--path", "match", "--tables", "{tables}"])
SESSION = ["--session", "{session}"]
MVP = ["--", "--uc", "{uc}", "--phase", "build", "--database", "{database}", "--warehouse", "{warehouse}", "--session", "{session}"]
MVP_REBUILD = ["rebuild" if x == "build" else x for x in MVP]
WALKS = {
    "REQ-1589": ("walknew2.mjs", ["--only", "REQ-1589"]),
    "REQ-067": ("walkreq067.mjs", [*SESSION, "--uc-id", "{uc_id}", "--warehouse", "{warehouse}"]),
    "REQ-330": ("walkask330.mjs", ["--uc-id", "{uc_id}", "--mvp-url", "{mvp_url}"]),
    "REQ-329": ("mvp_build.mjs", ["req329", *MVP]),
    "REQ-331": ("mvp_build.mjs", ["req331", *MVP, "--grouping", "{grouping}", "--fault"]),
    "REQ-199": ("mvp_build.mjs", ["req199", *MVP, "--grouping", "{grouping}"]),
    "REQ-214": ("walkreq_vibe.mjs", ["--phase", "start", "--uc-title", "{uc}", "--uc-id", "{uc_id}", *SESSION]),
    "REQ-288": ("mvpwalk288.mjs", SESSION),
    "REQ-226": ("walk1146_1151.mjs", ["--inspire", "{app_url}"]),
    "REQ-1284": ("walkreq1284.mjs", ["--catalog", "{catalog}", "--schema", "{schema}", "--unreadable", "{unreadable}"]),
    "REQ-1591": ("walknew2.mjs", ["--only", "REQ-1591", "--walk-scope", "{nm_scope}", "--demo-run", "{demo_run}"]),
    "REQ-294": ("walkx1.mjs", SESSION),
    "REQ-136": FULL_E2E,
    "REQ-336": FULL_E2E,
    "REQ-1547": ("walkNW5.mjs", ["--row", "REQ-1547", *SESSION]),
    "REQ-1548": FULL_E2E,
    "REQ-1549": ("walkNW5.mjs", ["--row", "REQ-1549", *SESSION]),
    "REQ-1552": ("walk1552.mjs", SESSION),
    "REQ-1540": ("walk1540.mjs", [*SESSION, "--uc", "{uc}", "--uc-id", "{uc_id}"]),
    "REQ-1541": ("walk1541.mjs", SESSION),
    "REQ-1537": ("walkreq1537.mjs", SESSION),
    "REQ-1538": ("walkNW5.mjs", ["--row", "REQ-1538", "--pdf", "{pdf}"]),
    "REQ-1539": ("journey.mjs", ["--phase", "review", "--session", "{session}", "--wait"]),
    "REQ-1536": ("walkreq1536.mjs", SESSION),
    "REQ-1557": FULL_E2E,
    "REQ-1558": ("walknew2.mjs", ["--only", "REQ-1558"]),
    "REQ-1571": ("walknew2.mjs", ["--only", "REQ-1571"]),
    "REQ-1572": ("walknew2.mjs", ["--only", "REQ-1572", "--walk-scope", "{nm_scope}", "--demo-run", "{demo_run}"]),
    "REQ-1533": ("walknew2.mjs", ["--only", "REQ-1533", "--session", "{foreign_session}", "--owner", "{owner}"]),
    "REQ-1601": ("journey_docs.mjs", [*SESSION, "--app-sp", "{app_sp}"]),
    "REQ-1636": FULL_E2E,
    "REQ-1640": ("mvp_build.mjs", ["req1640", *MVP, "--grouping", "{grouping}"]),
    "REQ-1635": ("mvp_build.mjs", ["req1635", *MVP_REBUILD, "--grouping", "{grouping}"]),
}
AFTER = {"REQ-067": "REQ-199", "REQ-1549": "REQ-199", "REQ-1558": "REQ-199", "REQ-1537": "REQ-1601"}
HEALTH = ("hz14probe.mjs", ["hz14", "--"])
CAP_MARK = "the cap is"
CAP_WAIT = 60
CAP_TRIES = 120
STORE_WAIT = 60
STORE_TRIES = 30
RUNTIME = ("session", "uc", "uc_id")
OPTIONAL = ("grouping", "pdf", "mvp_url", "demo_run", "app_sp")
FIXTURE = "rc_e2e_unreadable"
DENIED = ("INSUFFICIENT_PERMISSIONS", "PERMISSION_DENIED", "DOES NOT HAVE SELECT")
MISSING = ("TABLE_OR_VIEW_NOT_FOUND", "SCHEMA_NOT_FOUND")


def fixture_name(database):
    return database.split(".")[0] + "." + FIXTURE + ".t"
STORE_SQL = "select s.session_id, u.use_case, u.id from {database}.__inspire_session s join {database}.__inspire_usecases u on u.session_id = s.session_id where s.processing_status = 'done'{since} order by s.create_at desc, u.id limit 1"


def scope_rows(path=SCOPE):
    rows = []
    for line in pathlib.Path(path).read_text().splitlines():
        if line.startswith("---"):
            break
        if line.strip():
            rows.append(line.strip())
    return rows


def app_name(tag):
    m = re.search(r"rc\.(\d+)$", tag)
    return "inspire-rc" + m.group(1) if m else "inspire-" + re.sub(r"[^a-z0-9]", "", tag.lower())


def plan(tag, cfg, installer="install_release.py", release="release", assets="assets", build_profile=PROFILES[0]):
    app = app_name(tag)
    steps = [{"kind": "build", "profile": build_profile, "row": "-", "argv": [t for c in build_cmds(tag, assets, release, build_profile) for t in (*c, "&&")][:-1]}]
    for p in PROFILES:
        steps.append({"kind": "install", "profile": p, "row": "-", "argv": [
            "python3", installer, "--profile", p, "--release", release, "--folder", f"/Users/{{user}}/inspire-{app}", "--app", app, "--warehouse", "{warehouse}", "--catalog", "{catalog}"]})
    for p in PROFILES:
        steps.append({"kind": "health", "profile": p, "row": "-", "argv": walk_argv(p, app, *HEALTH)})
    own = [r for r in scope_rows() if WALKS[r] != FULL_E2E]
    order = [*own, "E2E"]
    for i, row in enumerate(order):
        script, extra = FULL_E2E if row == "E2E" else WALKS[row]
        p = PROFILES[(order.index(AFTER[row]) if row in AFTER and AFTER[row] in order else i) % len(PROFILES)]
        if row == "E2E":
            for q in PROFILES:
                steps.append({"kind": "walk", "profile": q, "row": "E2E", "argv": walk_argv(q, app, script, extra)})
                steps.append({"kind": "walk", "profile": q, "row": "E2E-MATCH", "argv": walk_argv(q, app, *MATCH_E2E)})
            continue
        if "{nm_scope}" in extra:
            p = next((q for q in PROFILES if cfg.get(q, {}).get("nm_scope")), p)
        steps.append({"kind": "walk", "profile": p, "row": row, "argv": walk_argv(p, app, script, extra)})
    home = {s["row"]: s["profile"] for s in steps if s["kind"] == "walk"}
    for s in steps:
        if s["row"] in AFTER and AFTER[s["row"]] in home and s["profile"] != home[AFTER[s["row"]]]:
            s["profile"] = home[AFTER[s["row"]]]
            s["argv"] = walk_argv(s["profile"], app, *WALKS[s["row"]])
    return steps


def build_cmds(tag, assets, release, profile=PROFILES[0]):
    rel = "app/agent/release/build_assets_serverless.py"
    return [
        ["python3", rel, "submit", "--profile", profile, "--ref", tag],
        ["python3", rel, "fetch", "--profile", profile, "--run", "{build_run}", "--folder", "{build_folder}", "--out", assets],
        ["SKIP_BUILD=1", "python3", "app/installer/release.py", "build", "--assets", assets, "--out", release, "--tag", tag],
    ]


def wait_run(run_id, profile, runner, sleep, interval=60, cap=5400):
    start = time.monotonic()
    while True:
        done = runner(["databricks", "jobs", "get-run", run_id, "-o", "json", "--profile", profile], capture_output=True, text=True)
        if done.returncode:
            return done.stdout + done.stderr
        state = json.loads(done.stdout)["state"]
        if state.get("life_cycle_state") in ("TERMINATED", "SKIPPED", "INTERNAL_ERROR"):
            result = state.get("result_state") or state["life_cycle_state"]
            return "" if result == "SUCCESS" else f"run {run_id} ended {result}"
        if time.monotonic() - start > cap:
            return f"run {run_id} still {state.get('life_cycle_state')} after {cap}s"
        sleep(interval)


def build(tag, assets, release, runner=subprocess.run, sleep=time.sleep, profile=PROFILES[0]):
    vals = {}
    for argv in build_cmds(tag, assets, release, profile):
        env = dict(os.environ)
        while "=" in argv[0]:
            k, v = argv[0].split("=", 1)
            env[k] = v
            argv = argv[1:]
        done = runner(fill(argv, vals), capture_output=True, text=True, cwd=ROOT, env=env)
        if done.returncode:
            return False, done.stdout + done.stderr
        m = re.search(r"^RUN (\S+) (\S+)", done.stdout, re.M)
        if m:
            vals = {"build_run": m.group(1), "build_folder": m.group(2)}
            err = wait_run(m.group(1), profile, runner, sleep) if "submit" in argv else ""
            if err:
                return False, err
    return True, ""


def walk_argv(profile, app, script, extra):
    return ["python3", "app/scripts/live_walk/submit_walk.py", "--profile", profile, *[x for q in PROFILES if q != profile for x in ("--also-profile", q)], "--app", "{app_url}", "--app-name", app, "--base", "/Workspace/Users/{user}/walks", "--wait", script, script.rsplit(".", 1)[0], *extra]


def fill(argv, values):
    out = []
    drop = {"{%s}" % k for k in OPTIONAL + (RUNTIME if values.get("app_session") else ()) if k not in values}
    for i, a in enumerate(argv):
        if a.startswith("--") and i + 1 < len(argv) and argv[i + 1] in drop:
            continue
        if a in drop:
            continue
        out.append(re.sub(r"\{(\w+)\}", lambda m: str(values.get(m.group(1), m.group(0))), a))
    return out


def step_values(step, cfg, app, store=None):
    vals = {**(store or {}).get(step["profile"], {}), **cfg.get("all", {}), **cfg.get(step["profile"], {})}
    vals.setdefault("app", app)
    if vals.get("database") and "." in str(vals["database"]):
        vals.setdefault("schema", FIXTURE)
        vals.setdefault("unreadable", fixture_name(vals["database"]))
    return {**vals, "app_url": fill([str(vals.get("app_url", "{app_url}"))], vals)[0]}


def unresolved(argv, vals=None, runtime=False):
    keys = sorted({m for a in argv for m in re.findall(r"\{(\w+)\}", a)})
    ready = runtime and vals and vals.get("warehouse") and vals.get("database")
    return [k for k in keys if not (ready and k in RUNTIME)]


def post_sql(profile, warehouse, sql, runner):
    body = {"warehouse_id": warehouse, "statement": sql, "wait_timeout": "50s"}
    return runner(["databricks", "--profile", profile, "api", "post", "/api/2.0/sql/statements", "--json", json.dumps(body)], capture_output=True, text=True)


def sql_json(profile, warehouse, sql, runner):
    done = post_sql(profile, warehouse, sql, runner)
    try:
        res = json.loads(done.stdout)
        res["status"]["state"]
        return res
    except (ValueError, KeyError, TypeError):
        raise RuntimeError(f"{sql}: {done.stdout}{getattr(done, 'stderr', '')}")


def run_sql(profile, warehouse, sql, runner):
    st = sql_json(profile, warehouse, sql, runner)["status"]
    if st["state"] != "SUCCEEDED":
        raise RuntimeError(f"{sql}: {st}")


def quoted(name):
    return ".".join("`" + x.replace("`", "``") + "`" for x in name.split("."))


def app_sp(profile, app, runner):
    got = runner(["databricks", "apps", "get", app, "-o", "json", "--profile", profile], capture_output=True, text=True)
    try:
        return json.loads(got.stdout)["service_principal_client_id"]
    except (ValueError, KeyError, TypeError):
        raise RuntimeError(f"no service principal for app {app}: {got.stdout}{getattr(got, 'stderr', '')}")


def walk_sp(profile, runner):
    got = runner(["databricks", "secrets", "get-secret", "inspire_walk", "client_id", "--profile", profile, "-o", "json"], capture_output=True, text=True)
    try:
        return base64.b64decode(json.loads(got.stdout)["value"]).decode()
    except (ValueError, KeyError, TypeError):
        raise RuntimeError(f"no walk principal in secret inspire_walk/client_id: {got.stdout}{getattr(got, 'stderr', '')}")


def probe(profile, warehouse, sql, runner):
    st = sql_json(profile, warehouse, sql, runner)["status"]
    if st["state"] == "SUCCEEDED":
        return "readable"
    err = json.dumps(st.get("error", {})).upper()
    for kind, marks in (("denied", DENIED), ("missing", MISSING)):
        if any(m in err for m in marks):
            return kind
    raise RuntimeError(f"{sql}: {st}")


def app_created(profile, app, runner):
    got = runner(["databricks", "apps", "get", app, "-o", "json", "--profile", profile], capture_output=True, text=True)
    try:
        return json.loads(got.stdout)["create_time"].replace("T", " ").rstrip("Z")
    except (ValueError, KeyError, TypeError, AttributeError):
        return ""


def resolve_store(profile, vals, runner=subprocess.run):
    created = app_created(profile, vals["app"], runner) if vals.get("app") else ""
    since = f" and s.create_at >= timestamp'{created}'" if created else ""
    done = post_sql(profile, vals["warehouse"], STORE_SQL.format(database=vals["database"], since=since), runner)
    try:
        res = json.loads(done.stdout)
        row = res["result"]["data_array"][0]
    except (ValueError, KeyError, IndexError, TypeError):
        return {}
    return dict(zip(RUNTIME, (row[0], row[1], row[2])))


def fixture_wanted(vals):
    return bool(vals.get("warehouse") and vals.get("database") and vals.get("unreadable") == fixture_name(vals["database"]))


def make_fixture(profile, vals, app, runner=subprocess.run):
    sp, wh, name = app_sp(profile, app, runner), vals["warehouse"], vals["unreadable"]
    schema, table = name.rsplit(".", 1)
    select = f"select 1 from {quoted(name)} limit 1"
    if probe(profile, wh, select, runner) != "denied":
        for sql in (f"create schema if not exists {quoted(schema)}", f"create or replace table {quoted(name)} (id int)", f"alter table {quoted(name)} set owner to {quoted(sp)}"):
            run_sql(profile, wh, sql, runner)
        if probe(profile, wh, select, runner) != "denied":
            raise RuntimeError(f"{name} is still readable to the walking identity")
    run_sql(profile, wh, f"grant browse on catalog {quoted(schema.split('.')[0])} to {quoted(walk_sp(profile, runner))}", runner)
    listing = sql_json(profile, wh, f"show tables in {quoted(schema)}", runner)
    if listing["status"]["state"] != "SUCCEEDED" or not any(table in r for r in (listing.get("result") or {}).get("data_array") or []):
        raise RuntimeError(f"{name} is not listed to the walking identity")
    return True


def grant_walk_tables(profile, vals, app, runner=subprocess.run, walker=False):
    tables = [t.strip() for t in str(vals.get("tables") or "").split(",") if t.strip().count(".") == 2]
    if not tables:
        return []
    sp = quoted(walk_sp(profile, runner) if walker else app_sp(profile, app, runner))
    sqls = [*dict.fromkeys(f"grant use catalog on catalog {quoted(t.split('.')[0])} to {sp}" for t in tables),
            *dict.fromkeys(f"grant use schema on schema {quoted(t.rsplit('.', 1)[0])} to {sp}" for t in tables),
            *dict.fromkeys(f"grant select on table {quoted(t)} to {sp}" for t in tables)]
    for sql in sqls:
        run_sql(profile, vals["warehouse"], sql, runner)
    return sqls


def run_after(first, step, values, out, runner=subprocess.run):
    if first:
        first.result()
    return run_walk(step, values, out, runner)


def store_for(profile, vals, runner=subprocess.run):
    return resolve_store(profile, vals, runner) or {"app_session": True}


def discover_first(profile, vals, steps, out, runner, store, sleep=time.sleep):
    step = next((x for x in steps if x["kind"] == "walk" and x["profile"] == profile and x["row"] == "E2E"), None)
    if not step or not store.get(profile, {}).get("app_session"):
        return None
    result = run_walk(step, vals, out, runner)
    for _ in range(STORE_TRIES):
        store[profile] = store_for(profile, vals, runner)
        if not store[profile].get("app_session") or result[1] != "PASS":
            break
        sleep(STORE_WAIT)
    return result


def run_walk(step, values, out, runner=subprocess.run, sleep=time.sleep):
    argv = fill(step["argv"], values)
    for _ in range(CAP_TRIES):
        done = runner(argv, capture_output=True, text=True, cwd=ROOT)
        if done.returncode == 0 or CAP_MARK not in done.stdout + done.stderr:
            break
        sleep(CAP_WAIT)
    (out / f"{step['kind'] if step['row'] == '-' else step['row']}_{step['profile']}.log").write_text(done.stdout + done.stderr)
    return step, "PASS" if done.returncode == 0 else "FAIL"


def main(argv=None, runner=subprocess.run):
    ap = argparse.ArgumentParser()
    ap.add_argument("--tag", required=True)
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--config", help="JSON: {profile: {warehouse, catalog, database, session, app_url, ...}, \"all\": {uc, tables, owner, ...}}")
    ap.add_argument("--installer", default="install_release.py")
    ap.add_argument("--release", help="built release dir; built from --tag when absent")
    ap.add_argument("--out", default="rc_e2e_out")
    ap.add_argument("--jobs", type=int, default=2)
    ap.add_argument("--build-profile", default=PROFILES[0], choices=PROFILES)
    a = ap.parse_args(argv)
    cfg = json.loads(pathlib.Path(a.config).read_text()) if a.config else {}
    steps = plan(a.tag, cfg, a.installer, a.release or "release", build_profile=a.build_profile)
    rows = [s["row"] for s in steps if s["kind"] == "walk"]
    covered = len([r for r in scope_rows() if r in rows or WALKS[r] == FULL_E2E])
    if a.dry_run:
        blocked = 0
        for s in steps:
            shown = s["argv"] if s["kind"] == "build" else fill(s["argv"], step_values(s, cfg, app_name(a.tag)))
            vals = step_values(s, cfg, app_name(a.tag))
            miss = [] if s["kind"] == "build" else unresolved(shown, vals, True)
            late = [] if s["kind"] == "build" else [k for k in unresolved(shown) if k not in miss]
            blocked += bool(miss)
            print(f"{s['kind']:7} {s['profile']:7} {s['row']:9} " + (("BLOCKED " + ",".join(miss) + " ") if miss else "") + (("RUNTIME " + ",".join(late) + " ") if late else "") + " ".join(shown))
        print(f"BLOCKED steps {blocked}")
        print("E2E walk also covers " + ",".join(r for r in scope_rows() if WALKS[r] == FULL_E2E))
        print(f"rows covered {covered}/{len(scope_rows())} plus E2E walk; profiles {','.join(PROFILES)}; nothing submitted")
        return 0
    out = pathlib.Path(a.out).resolve()
    out.mkdir(parents=True, exist_ok=True)
    if not a.release:
        a.release = str(out / "release")
        ok, log = build(a.tag, str(out / "assets"), a.release, profile=a.build_profile)
        (out / "build.log").write_text(log)
        if not ok:
            print("build\tmy-aws\t-\tFAIL")
            return 1
        steps = plan(a.tag, cfg, a.installer, a.release, build_profile=a.build_profile)
    def profile_steps(p):
        table = []
        for kind in ("install", "health"):
            for s in (x for x in steps if x["kind"] == kind and x["profile"] == p):
                vals = step_values(s, cfg, app_name(a.tag))
                if unresolved(fill(s["argv"], vals)):
                    table.append((s["kind"], s["profile"], s["row"], "BLOCKED " + ",".join(unresolved(fill(s["argv"], vals)))))
                    continue
                if kind == "health" and (("install", s["profile"], "-", "PASS") not in table):
                    table.append((kind, s["profile"], "-", "SKIPPED install failed"))
                elif kind == "install":
                    r = runner(fill(s["argv"], vals), capture_output=True, text=True)
                    (out / f"install_{s['profile']}.log").write_text(r.stdout + r.stderr)
                    table.append((kind, s["profile"], "-", "PASS" if r.returncode == 0 else "FAIL"))
                else:
                    _, v = run_walk(s, vals, out, runner)
                    table.append((kind, s["profile"], "-", v))
        return table
    with concurrent.futures.ThreadPoolExecutor(len(PROFILES)) as pool:
        table = [t for part in pool.map(profile_steps, PROFILES) for t in part]
    if any(v != "PASS" for _, _, _, v in table):
        print("\n".join("\t".join(t) for t in table))
        return 1
    store, broken, ungranted = {}, {}, {}
    for p in PROFILES:
        v = step_values({"profile": p}, cfg, app_name(a.tag))
        if v.get("warehouse"):
            try:
                grant_walk_tables(p, v, app_name(a.tag), runner)
                grant_walk_tables(p, v, app_name(a.tag), runner, walker=True)
            except Exception as e:
                ungranted[p] = str(e)
        if v.get("warehouse") and v.get("database") and not all(k in v for k in RUNTIME):
            store[p] = store_for(p, v)
        store.setdefault(p, {})["app_sp"] = app_sp(p, app_name(a.tag), runner)
        if fixture_wanted(v):
            try:
                make_fixture(p, v, app_name(a.tag), runner)
            except RuntimeError as e:
                broken[p] = str(e)
    seeded = {}
    with concurrent.futures.ThreadPoolExecutor(len(PROFILES)) as pool:
        for p, r in zip(PROFILES, pool.map(lambda q: None if q in ungranted or q in broken else discover_first(q, step_values({"profile": q}, cfg, app_name(a.tag)), steps, out, runner, store), PROFILES)):
            if r:
                seeded[p] = r
    table += [("walk", s["profile"], s["row"], v) for s, v in seeded.values()]
    with concurrent.futures.ThreadPoolExecutor(a.jobs * len(PROFILES)) as pool:
        futs, by_row = [], {}
        for s in sorted((x for x in steps if x["kind"] == "walk" and not (x["row"] == "E2E" and x["profile"] in seeded)), key=lambda x: x["row"] in AFTER):
            if s["profile"] in ungranted:
                table.append(("walk", s["profile"], s["row"], "FAIL grant: " + ungranted[s["profile"]]))
                continue
            vals = step_values(s, cfg, app_name(a.tag), store)
            miss = unresolved(fill(s["argv"], vals))
            if s["profile"] in broken:
                table.append(("walk", s["profile"], s["row"], "FAIL fixture: " + broken[s["profile"]]))
            elif miss:
                table.append(("walk", s["profile"], s["row"], "BLOCKED " + ",".join(miss)))
            else:
                after = by_row.get((AFTER.get(s["row"]), s["profile"]))
                futs.append(by_row.setdefault((s["row"], s["profile"]), pool.submit(run_after, after, s, vals, out, runner)))
        table += [("walk", s["profile"], s["row"], v) for s, v in (f.result() for f in futs)]
    text = "\n".join("\t".join(t) for t in table)
    (out / "table.tsv").write_text(text + "\n")
    print(text)
    return 0 if all(t[3] == "PASS" for t in table) else 1


if __name__ == "__main__":
    sys.exit(main())
