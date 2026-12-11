#!/usr/bin/env python3
"""End-to-end CUJ smoke on an installed Inspire build (b238, re-run after each install).

Path: start -> Find -> Classify -> Run -> Review use cases -> Build one use case -> its Genie Agent and App -> export docs (en + another language).
Each step is one existing serverless walk (submit_walk.py); a step is PASS if its rows are all PASS/AMBER, FAIL if any row FAILs or the walk gives no results.
Read-only except: Discover run (new session), Build MVP of ONE use case, document generation. Never uses fixture c52fx_C, creates no tables of its own.

usage: e2e_smoke.py [--app URL] [--session SID] [--title UC] [--out report.md] [--skip start,review,build,assets,docs]
  --session SID  reuse a finished Discover session (skips the start step; Find/Classify/Run are then NOT-RUN)
  --title UC     use case to build (default: first use case of Review)
Exit 0 only if every step PASS. Report: markdown table with run ids and per-step verdicts, plus <out>.json.
"""
import argparse, json, os, re, subprocess, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
P = "my-uae"
FX = ("179688467751026902", "898140906151986")  # fixture c52fx_C, never used

ap = argparse.ArgumentParser()
ap.add_argument("--app", default="https://inspire-rc2g-uae-3642885996758754.14.azure.databricksapps.com")
ap.add_argument("--session", default=""); ap.add_argument("--title", default="")
ap.add_argument("--out", default=f"/tmp/e2e_smoke_report_{os.getpid()}.md"); ap.add_argument("--skip", default="")
ap.add_argument("--lang2", default="ja", help="second document language label for the docs step note")
A = ap.parse_args()
if A.session in FX:
    sys.exit("REFUSE: fixture c52fx_C")
skip = set(filter(None, A.skip.split(",")))
steps = []  # {step, verdict, run_id, detail}


def db(*a):
    return subprocess.check_output(["databricks", *a, "-p", P], text=True)


def walk(script, label, *args, subdir="", timeout=5400):
    """Run one walk through its own submit_walk.py, wait, return (run_id, out_folder, rows, meta)."""
    d = os.path.join(HERE, subdir) if subdir else HERE
    cmd = [sys.executable, "-I", "submit_walk.py", script, "--app", A.app, "--label", label, "--timeout", str(timeout), "--", *args]
    p = subprocess.run(cmd, cwd=d, capture_output=True, text=True)
    m = re.search(r"^SUBMITTED (\{.*\})$", p.stdout, re.M)
    rec = json.loads(m.group(1)) if m else {}
    rows, meta = [], {}
    if rec:
        try:
            r = json.loads(db("workspace", "export", f"{rec['out']}/results.json", "--format", "AUTO"))
            rows, meta = r.get("rows", []), r.get("meta", {})
        except Exception:
            pass
    return rec.get("run_id"), rec.get("out"), rows, meta, p.stdout[-1500:] + p.stderr[-500:]


def verdict(rows, want=None):
    sel = [r for r in rows if not want or want(r["id"])]
    if not sel:
        return "FAIL", "no rows"
    bad = [r["id"] for r in sel if r.get("rag") == "FAIL"]
    amb = [r["id"] for r in sel if r.get("rag") == "AMBER"]
    return ("FAIL" if bad else "PASS"), (f"FAIL rows {bad}" if bad else "") + (f" AMBER rows {amb}" if amb else "") or f"{len(sel)} rows PASS"


def add(step, v, run_id, detail):
    steps.append({"step": step, "verdict": v, "run_id": run_id, "detail": detail})
    print(f"[{time.strftime('%H:%M:%S')}] {v} {step} run={run_id} {detail}", flush=True)


session, title, out_start = A.session, A.title, None
# 1 start + Find + Classify + Run: wizard to the launched Discover run (journey.mjs --phase start --plan merge)
if "start" not in skip and not session:
    rid, out, rows, meta, tail = walk("journey.mjs", "e2e_start", "--phase", "start", "--plan", "merge")
    session = str(meta.get("session") or "")
    for step, ids in (("Start (Home, Get Started, wizard Start+Path)", ("J01", "J02", "W01", "W02")), ("Find (Data step, tables chosen)", ("W03",)), ("Classify (Classify step + Links/Filters/Domains)", ("W04", "W05", "W06", "W07")), ("Run (Review and start, Discover launched)", ("W08", "W09", "M01"))):
        v, d = verdict(rows, lambda i, ids=ids: i.startswith(ids))
        if step.startswith("Run") and not session:
            v, d = "FAIL", "no session id from launch " + d
        add(step, v, rid, d)
else:
    for s in ("Start", "Find", "Classify", "Run"):
        add(s, "NOT-RUN", None, "reused --session " + session if session else "skipped")
if not session:
    add("Review", "NOT-RUN", None, "no session"); session = ""
# 2 Review: wait for the Discover run, open Review, detail, value dialog (read-only)
if session and "review" not in skip:
    rid, out, rows, meta, tail = walk("journey.mjs", "e2e_review", "--phase", "review", "--session", session, "--wait", "--read-only")
    title = title or meta.get("uc") or ""
    v, d = verdict(rows)
    add(f"Review use cases (discover end: {meta.get('discoverEnd')}, {len(meta.get('ucTitles') or [])} use cases)", v, rid, d)
# 3 Build one use case (Build MVP wizard to Build it Now)
if session and title and "build" not in skip:
    rid, out, rows, meta, tail = walk("journey_mvp.mjs", "e2e_build", "--phase", "build", "--session", session, "--title", title, "--submit")
    v, d = verdict(rows)
    add(f"Build one use case ({title})", v, rid, d)
# 4 Genie Agent and App of the built card (c12 card asset links; c08 Ask Genie in the generated App); retry while the build runs
if session and title and "assets" not in skip:
    for attempt in range(1, 7):
        rid, out, rows, meta, tail = walk("cujc_appassets.mjs", f"e2e_assets{attempt}", "--cuj", "c12", "--session", session, "--usecase", title, subdir="cuj_c")
        v, d = verdict(rows)
        if v == "PASS":
            break
        time.sleep(300)  # the build job may still be running
    add(f"Genie Agent and App links of the built card (attempt {attempt})", v, rid, d)
# 5 export docs: English (all kinds, journey_docs) and a second language (docs_extra D06)
if session and "docs" not in skip:
    rid, out, rows, meta, tail = walk("journey_docs.mjs", "e2e_docs_en", "--session", session)
    v, d = verdict(rows)
    add("Export docs, English (all document kinds)", v, rid, d)
    rid, out, rows, meta, tail = walk("docs_extra.mjs", "e2e_docs_lang", "--session", session, "--cuj", "D06", "--cells", "desktop/light", subdir="cov_docs")
    v, d = verdict(rows)
    add("Export docs, other languages (ar/ja/fr, D06)", v, rid, d)

lines = ["| Step | Result | Run id | Detail |", "|---|---|---|---|"] + [f"| {s['step']} | {s['verdict']} | {s['run_id'] or '-'} | {s['detail']} |" for s in steps]
hdr = f"# e2e smoke, app {A.app}, session {session or '-'}, {time.strftime('%Y-%m-%dT%H:%MZ', time.gmtime())}\n\n"
open(A.out, "w").write(hdr + "\n".join(lines) + "\n")
json.dump({"app": A.app, "session": session, "title": title, "steps": steps}, open(A.out + ".json", "w"), indent=1)
print(hdr + "\n".join(lines))
sys.exit(0 if all(s["verdict"] == "PASS" for s in steps) else 1)
