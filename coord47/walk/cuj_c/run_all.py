#!/usr/bin/env python3.12
"""Walk all 24 WS-CUJ-C CUJs (C01..C24): one serverless job per runnable script, in parallel; write coord47/ws/cuj_c_runall.md.

usage: run_all.py [--only C01,C04] [--mvp-session SID] [--mvp NAME|NAME2] [--session SID] [--name RUN] [--dry-run] [--timeout S] [--app URL]
needs: none = no MVP; mvp = any built MVP (--mvp-session); own_mvp = a c47c_ MVP we built (--mvp or MVP-BUILT: lines of cuj_c_setup.md);
two_mvps = two own MVPs. An unmet need prints BLOCKED-NO-MVP (no own MVP built yet).
A CUJ with no walk script prints NO-SCRIPT. CUJs sharing one script+args run in one job (label c47c_all_<first cuj>_<stamp>).
"""
import argparse, json, os, re, subprocess, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
WS_MD = os.path.join(HERE, "..", "..", "ws", "cuj_c_runall.md")
SETUP_MD = os.path.join(HERE, "..", "..", "ws", "cuj_c_setup.md")
WALKS = "/Workspace/Users/amr.ali@databricks.com/inspire_c47/walks"
P = "my-uae"
RO_SESSION = "179667240474257831"  # WS-DEPLOYWALK, read only
RO_NAME = "C47 bakery walk"
# cuj -> (script, args template, needs, row id prefixes owned by the CUJ). {S} session, {N} run name, {M} mvp session, {U} own MVP names (a|b), {U1} first own MVP, {A} generated App url
CUJS = {
    "C01": ("cujc_buildpage.mjs", ["--session", "{S}", "--name", "{N}"], "none", ["C01_"]),
    "C02": ("cujc_wizard.mjs", ["--session", "{S}", "--name", "{N}"], "none", ["C02_"]),
    "C03": (None, [], "mvp", []),
    "C04": (None, [], "none", []),  # only explore scripts exist (cujc_refusal_explore*.mjs, no rows)
    "C05": (None, [], "mvp", []),
    "C06": ("cujc_appcore.mjs", ["--cuj", "c06", "--session", "{M}", "--matrix", "1"], "mvp", ["C06_"]),
    "C07": ("cujc_appcore.mjs", ["--cuj", "c07", "--session", "{M}", "--matrix", "1"], "mvp", ["C07_"]),
    "C08": ("cujc_appassets.mjs", ["--cuj", "c08", "--session", "{M}", "--matrix", "1"], "mvp", ["C08"]),
    "C09": ("cujc_appassets.mjs", ["--cuj", "c09", "--session", "{M}", "--matrix", "1"], "mvp", ["C09"]),
    "C10": ("cujc_appassets.mjs", ["--cuj", "c10", "--session", "{M}", "--matrix", "1", "--write", "1", "--usecase", "{U1}"], "own_mvp", ["C10"]),
    "C11": ("cujc_appassets.mjs", ["--cuj", "c11", "--session", "{M}", "--matrix", "1"], "mvp", ["C11"]),
    "C12": ("cujc_appassets.mjs", ["--cuj", "c12", "--session", "{M}", "--matrix", "1"], "mvp", ["C12"]),
    "C13": ("cujc_vibe.mjs", ["--phase", "vibe", "--mvp", "{U1}", "--ask", "c47c add a column", "--previous", "keep"], "own_mvp", ["V"]),
    "C14": ("cujc_vibe.mjs", ["--phase", "rollback", "--mvp", "{U1}", "--to", "1"], "own_mvp", ["R"]),
    "C15": ("cujc_vibe.mjs", ["--phase", "check", "--mvp", "{U1}"], "own_mvp", ["K"]),
    "C16": (None, [], "own_mvp", []),
    "C17": ("cujc_lifecycle.mjs", ["--phase", "uninstall", "--session", "{S}", "--uc", "{U1}"], "own_mvp", ["C17"]),
    "C18": ("cujc_lifecycle.mjs", ["--phase", "bulk", "--session", "{S}", "--ucs", "{U}"], "two_mvps", ["C18"]),
    "C19": ("cujc_buildpage.mjs", ["--session", "{S}", "--name", "{N}"], "none", ["C19_"]),
    "C20": ("cujc_lifecycle.mjs", ["--phase", "marketplace", "--session", "{S}"], "none", ["C20"]),
    "C21": (None, [], "own_mvp", []),
    "C22": (None, [], "mvp", []),
    "C23": ("cujc_appcore.mjs", ["--cuj", "c23", "--session", "{M}", "--matrix", "1"], "two_mvps", ["C23_"]),
    "C24": ("cujc_appcore.mjs", ["--cuj", "c24", "--session", "{M}", "--matrix", "1"], "mvp", ["C24_"]),
}
RANK = {"FAIL": 3, "AMBER": 2, "NOT-RUN": 1, "PASS": 0}


def db(*a, parse=True):
    o = subprocess.check_output(["databricks", *a, "-p", P], text=True)
    return json.loads(o) if parse and o.strip() else o


def setup_text():
    """cuj_c_setup.md, cuj_c_setup31.md and the registry cuj_c_mvps.md (local files; setup31 falls back to its branch on origin)."""
    txt = ""
    for f in (SETUP_MD, SETUP_MD.replace("setup.md", "setup31.md"), SETUP_MD.replace("setup.md", "mvps.md")):  # c49: cuj_c_mvps.md is the MVP registry
        try:
            txt += open(f).read()
        except OSError:
            if f.endswith("setup31.md"):
                try:
                    txt += subprocess.check_output(["git", "-C", HERE, "show", "origin/state/c47-cuj-c-setup31:coord47/ws/cuj_c_setup31.md"], text=True, stderr=subprocess.DEVNULL)
                except Exception:
                    pass
    return txt


def own_mvps():
    """Own built MVPs from lines 'MVP-BUILT: c47c_<name> ... session=<id>' of the setup files: (names, sessions)."""
    names, sess = [], []
    for ln in setup_text().splitlines():
        m = re.search(r"MVP-BUILT:\s*(c47c_[^|\n]*?)\s*(?:\||$|session)", ln)
        if m:
            names.append(m.group(1).strip())
            sm = re.search(r"session[ =:]+(\d{12,})", ln)
            if sm and sm.group(1) not in sess:
                sess.append(sm.group(1))
    return names, sess


def unmet(need, ctx):
    if need == "mvp" and not ctx["M"]:
        return "no MVP session (--mvp-session)"
    if need == "own_mvp" and not ctx["own"]:
        return "no own c47c_ MVP (setup files have no MVP-BUILT line; --mvp)"
    if need == "two_mvps" and len(ctx["own"]) < 2:
        return "fewer than two own c47c_ MVPs"
    return None


def fill(tpl, ctx):
    sub = {"{S}": ctx["S"], "{N}": ctx["N"], "{M}": ctx["M"] or "", "{U}": "|".join(ctx["own"]), "{U1}": (ctx["own"] or [""])[0]}
    return [sub.get(t, t) for t in tpl]


def submit(script, argv, label, app, timeout):
    cmd = [sys.executable, os.path.join(HERE, "submit_walk.py"), script, "--label", label, "--no-wait", "--timeout", str(timeout)]
    if app:
        cmd += ["--app", app]
    out = subprocess.check_output(cmd + ["--", *argv], text=True, cwd=HERE)
    return json.loads(out.split("SUBMITTED ", 1)[1].splitlines()[0])


def env_504(r):
    """A row whose only faults are 504s of /implement/run|check (shared X-Small warehouse queueing, ~50 s): AMBER-env, raw evidence kept."""
    bad = r.get("badResponses") or []
    return bool(bad) and all(re.match(r"504 \w+ /api/inspire/implement/\S*(run|check)", b) for b in bad) and not r.get("pageErrors") \
        and all("504" in c for c in r.get("consoleErrors") or [])


def app_running(names):
    """REQ-461: `databricks apps get <app>` must report RUNNING (app and compute status) just before a walk that opens a generated App."""
    out = []
    for n in names:
        try:
            o = db("apps", "get", n, "-o", "json")
            st, cs = (o.get("app_status") or {}).get("state"), (o.get("compute_status") or {}).get("state")
            out.append(f"{n}: app={st} compute={cs}" + ("" if st == "RUNNING" and cs == "ACTIVE" else " NOT-RUNNING"))
        except Exception as exc:
            out.append(f"{n}: unreadable ({type(exc).__name__})")
    return "; ".join(out) or "generated App name unknown (--gen-apps): not checked"


def rag_of(rows):
    for r in rows:
        if r.get("rag") == "FAIL" and env_504(r):
            r["rag"] = "AMBER"; r["cause"] = "AMBER-env: 504 from shared warehouse queueing; " + str(r.get("badResponses"))
    return max((r.get("rag", "NOT-RUN") for r in rows), key=lambda x: RANK.get(x, 1), default="NOT-RUN")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", default=""); ap.add_argument("--mvp-session", default=""); ap.add_argument("--mvp", default="")
    ap.add_argument("--session", default=RO_SESSION); ap.add_argument("--name", default=RO_NAME)
    ap.add_argument("--max-parallel", type=int, default=3, help="cap of active c47c walk jobs, all WS-CUJ-C sessions together"); ap.add_argument("--stagger", type=int, default=120)
    ap.add_argument("--gen-apps", default="", help="generated App names to check RUNNING (default: app=<name> on MVP-BUILT lines)")
    ap.add_argument("--sql-check", action="append", default=[], help="label=SQL, passed to every script as --sql-check (hook: a script compares a browser number with the same SQL number)")
    ap.add_argument("--app", default=""); ap.add_argument("--timeout", type=int, default=5400); ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()
    only = [c.strip().upper() for c in a.only.split(",") if c.strip()] or list(CUJS)
    names, sess = own_mvps()
    gen = [g for g in a.gen_apps.split(",") if g] or re.findall(r"MVP-BUILT:[^\n]*?app=([\w-]+)", setup_text())
    ctx = {"S": a.session, "N": a.name, "M": a.mvp_session or (sess[0] if sess else ""), "own": [m for m in a.mvp.split("|") if m] or names}
    stamp = time.strftime("%Y%m%dT%H%M%SZ", time.gmtime())
    jobs, plan = {}, {}  # (script, args) -> job ; cuj -> status
    for c in only:
        script, tpl, need, pre = CUJS[c]
        if script is None:
            plan[c] = ("NO-SCRIPT", None); continue
        why = unmet(need, ctx)
        if why:
            plan[c] = ("BLOCKED-NO-MVP", why); continue
        argv = fill(tpl, ctx) + [x for q in a.sql_check for x in ("--sql-check", q)]
        key = (script, tuple(argv))
        if key not in jobs:
            jobs[key] = {"script": script, "args": argv, "cujs": [], "label": f"c47c_all_{c.lower()}"}
        jobs[key]["cujs"].append(c); plan[c] = ("RUN", jobs[key])
    for c in only:
        print(c, plan[c][0], plan[c][1]["script"] + " " + " ".join(plan[c][1]["args"]) if plan[c][0] == "RUN" else (plan[c][1] or ""))
    if a.dry_run:
        return
    # shared App: fewer than --max-parallel active c47c jobs overall, --stagger seconds between our submits (coordinator 49 rule)
    def poll(j):
        r = db("jobs", "get-run", str(j["rec"]["run_id"]), "-o", "json")
        if r["state"].get("life_cycle_state") in ("TERMINATED", "SKIPPED", "INTERNAL_ERROR"):
            j["state"] = r["state"].get("result_state") or r["state"].get("life_cycle_state")
        return "state" not in j
    def active():  # every active run of any WS-CUJ-C session (run names carry the c47c_ label)
        o = db("jobs", "list-runs", "--active-only", "-o", "json")
        runs = o.get("runs", []) if isinstance(o, dict) else o
        return sum(1 for r in runs if "c47c" in (r.get("run_name") or ""))
    running, last = [], 0
    for j in jobs.values():
        while True:
            running = [x for x in running if poll(x)]
            if time.time() - last >= a.stagger and active() < a.max_parallel:
                break
            time.sleep(15)
        j["apps"] = app_running(gen) if any(CUJS[c][2] != "none" for c in j["cujs"]) else "-"
        j["rec"] = submit(j["script"], j["args"], j["label"], a.app, a.timeout)
        last = time.time(); running.append(j)
        print("SUBMITTED", j["label"], j["rec"]["run_id"], flush=True)
    while running:
        time.sleep(30)
        running = [x for x in running if poll(x)]
    for j in jobs.values():
        out = j["rec"]["out"]
        for name, key in (("results.json", "res"), ("app_version.json", "ver")):
            try:
                j[key] = json.loads(db("workspace", "export", f"{out}/{name}", "--format", "AUTO", parse=False))
            except Exception:
                j[key] = None
    lines = [f"# WS-CUJ-C run_all results ({stamp})", "",
             f"Command: `python3.12 coord47/walk/cuj_c/run_all.py {' '.join(sys.argv[1:])}`; session {ctx['S']}, run name {ctx['N']}, MVP session {ctx['M'] or '-'}, own MVPs {'|'.join(ctx['own']) or '-'}.", "",
             "| CUJ | RAG | Job run | Results folder | App version | Detail |", "|---|---|---|---|---|---|"]
    lines[2:2] = ["Hook: `--sql-check label=SQL` (repeatable) is passed to every walk script as `--sql-check`; a script can run the same SQL and compare the number shown in the browser (REQ-461). Generated-App CUJs record `databricks apps get` status just before the walk.", ""]
    for c in only:
        st, j = plan[c]
        if st != "RUN":
            lines.append(f"| C47-CUJ-{c} | {st} | - | - | - | {j or 'no row-structured walk script yet'} |"); continue
        rows = [r for r in (j["res"] or {}).get("rows", []) if any(r["id"].startswith(p) for p in CUJS[c][3])]
        rag = rag_of(rows) if rows else ("FAIL" if j["state"] != "SUCCESS" else "NOT-RUN")
        if j["state"] != "SUCCESS":  # c49: a crashed or failed walk job is red even when the rows it wrote before dying passed
            rag = "FAIL"
        worst = [f"{r['id']} {r['viewport']}/{r['theme']}: {(r.get('error') or r.get('cause') or r.get('detail') or '')[:90]}" for r in rows if r.get("rag") == rag and rag != "PASS"][:3]
        ver = "%s %s" % (((j["ver"] or {}).get("agentVersion")) or "?", ((j["ver"] or {}).get("jsBundle")) or "")
        lines.append(f"| C47-CUJ-{c} | {rag} | {j['rec']['run_id']} ({j['state']}) | {j['rec']['out']} | {ver} | {len(rows)} rows; {'; '.join(worst) or 'all PASS'}; generated App status before walk: {j.get('apps', '-')} |".replace("\n", " "))
    os.makedirs(os.path.dirname(WS_MD), exist_ok=True)
    open(WS_MD, "w").write("\n".join(lines) + "\n")
    print("\n".join(lines))


main()
