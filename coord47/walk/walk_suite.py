#!/usr/bin/env python3
"""Merge-gate walk suite: ONE serverless run, one task per walk, one RAG table (C47-P0-05).

usage: /usr/bin/python3.12 -I walk_suite.py --app URL [--session ID] [--sha SHA] [--write] [--parallel 4] [--skip smoke,matrix,start,review,docs]
Read-only by default: smoke, matrix (6 cells), journey start (stops before launch), review/detail + value dialog, Documents panel (list, download, view).
--write adds the writes: Discover launch, Calculate value (Recalculate, Accept), Generate documents.
Build MVP is NOT in the suite, not even with --write: rule 7 (the Implement wizard would subscribe the signed-in principal to failure emails)
and the App SP still lacks READ METADATA on samples.* (MVP build costs ~8 min of policy retries and fails); see journey_mvp.mjs for the separate walk.
--sha proves the install first (/api/defaults envSkipsSetupWizard true, frontendBuild.jsBundle = served index.html bundle = bundle recorded in installs.jsonl for that SHA).
No notifications: email_notifications {} and no webhooks. Walks needing --session are NOT-RUN without it.
"""
import argparse, json, os, subprocess, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "..", "tools", "install"))  # python -I drops the script dir; the one installer lives in tools/install
import install_sha  # noqa: E402  shared: db(), walk_token(), served_state()

WS = os.environ.get("WALK_WS") or f"/Workspace/Users/{install_sha._me()}/inspire_c47/walks"   # WALK_WS overrides; default is the current user
DEFAULT_APP = "https://inspire-rc2g-uae-3642885996758754.14.azure.databricksapps.com"
db = install_sha.db


def walks(session, write):
    s = ["--session", session]
    return {  # key: (script, args, needs_session)
        "smoke": ("smoke.mjs", [], False),
        "matrix": ("matrix.mjs", s, True),
        "start": ("journey.mjs", ["--phase", "start"] + ([] if write else ["--no-launch"]), False),
        "review": ("journey.mjs", ["--phase", "review"] + s + ([] if write else ["--read-only"]), True),
        "docs": ("journey_docs.mjs", s + ([] if write else ["--read-only"]), True),
    }


def prove(app, sha):
    tok = install_sha.walk_token()
    d, served = install_sha.served_state(app, tok)
    fb = (d.get("frontendBuild") or {}).get("jsBundle")
    rec = None
    ip = os.environ.get("INSTALLS_JSONL") or os.path.join(HERE, "..", "..", "tools", "install", "installs.jsonl")   # written by install_sha.py; absent = no install record = RED, not a crash
    for line in (open(ip) if os.path.exists(ip) else []):
        j = json.loads(line)
        if j.get("result") == "GREEN" and j.get("sha", "").startswith(sha) and j.get("url", "").rstrip("/") == app:
            rec = j
    ok = d.get("envSkipsSetupWizard") is True and served == [fb] and bool(rec) and rec["build_jsBundle"] == fb
    return ok, {"sha": sha, "envSkipsSetupWizard": d.get("envSkipsSetupWizard"), "defaults_jsBundle": fb, "served_index_js": served,
                "recorded_build_jsBundle": rec and rec["build_jsBundle"], "agentVersion": d.get("agentVersion")}


def summarize(key, res, state):
    if res is None:
        return {"walk": key, "rows": 0, "green": 0, "red": 1, "amber": 0, "first_red": [f"no results.json (task {state})"]}
    rows = res.get("rows", [])
    red = [r for r in rows if r.get("rag") == "FAIL"]
    reason = lambda r: f"{r['id']}: " + (r.get("error") or "; ".join(r.get("why") or []) or "console/4xx-5xx")[:110]
    first = [reason(r) for r in red[:3]]
    crashed = state != "SUCCESS" and not red  # walk_job fails the task only on rc != 0: no FAIL row means the script died mid-walk
    if crashed:
        first.insert(0, f"walk crashed (task {state}) after {len(rows)} rows; see walk.log")
    return {"walk": key, "rows": len(rows), "green": sum(r.get("rag") == "PASS" for r in rows), "red": len(red) + crashed,
            "amber": sum(r.get("rag") in ("AMBER", "NOT-RUN") for r in rows), "first_red": first}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--app", default=DEFAULT_APP)
    ap.add_argument("--session", default="")
    ap.add_argument("--sha", default="")
    ap.add_argument("--write", action="store_true")
    ap.add_argument("--parallel", type=int, default=4, help="max parallel tasks (capped at 4: the shared warehouse 504/500s when busy)")
    ap.add_argument("--skip", default="", help="comma list of walks to skip: smoke,matrix,start,review,docs")
    ap.add_argument("--timeout", type=int, default=7200)
    a = ap.parse_args()
    app = a.app.rstrip("/")
    par = max(1, min(a.parallel, 4))
    proof = None
    if a.sha:
        ok, proof = prove(app, a.sha)
        print(("INSTALL PROOF GREEN " if ok else "INSTALL PROOF RED ") + json.dumps(proof))
        if not ok:
            sys.exit(2)
    else:
        print("install proof skipped (no --sha)")
    skip = {s for s in a.skip.split(",") if s}
    todo, summary = {}, []
    for k, (script, args, needs) in walks(a.session, a.write).items():
        if k in skip or (needs and not a.session):
            summary.append({"walk": k, "rows": 0, "green": 0, "red": 0, "amber": 1, "first_red": ["skipped" if k in skip else "NOT-RUN: no --session"]})
        else:
            todo[k] = (script, args)
    stamp = time.strftime("%Y%m%dT%H%M%SZ", time.gmtime())
    out = f"{WS}/suite_{stamp}"
    sd = f"{out}/_scripts"  # per-run copy: never overwrite a script a running task reads
    run_id = None
    if todo:
        db("workspace", "mkdirs", sd, parse=False)
        for f in sorted(os.listdir(HERE)):
            if f.endswith((".mjs", ".sh")) or f == "walk_job.py":
                db("workspace", "import", f"{sd}/{f}", "--file", os.path.join(HERE, f), "--format", "RAW", "--overwrite", parse=False)
        keys = list(todo)
        tasks = [{"task_key": k, "environment_key": "e", "timeout_seconds": a.timeout, "max_retries": 0, "disable_auto_optimization": True,
                  **({"depends_on": [{"task_key": keys[i - par]}]} if i >= par else {}),  # at most `par` tasks at once
                  "spark_python_task": {"python_file": f"{sd}/walk_job.py", "parameters": [sd, todo[k][0], f"{out}/{k}", app, *todo[k][1]]}}
                 for i, k in enumerate(keys)]
        body = {"run_name": f"inspire c47 walk suite {stamp}", "email_notifications": {}, "webhook_notifications": {},
                "notification_settings": {"no_alert_for_skipped_runs": True, "no_alert_for_canceled_runs": True},
                "timeout_seconds": a.timeout * ((len(keys) + par - 1) // par), "tasks": tasks,
                "environments": [{"environment_key": "e", "spec": {"client": "4"}}]}
        run_id = db("jobs", "submit", "--no-wait", "--json", json.dumps(body))["run_id"]
        with open(os.path.join(HERE, "walks.jsonl"), "a") as fh:
            fh.write(json.dumps({"run_id": run_id, "script": "walk_suite.py", "label": "suite", "out": out, "args": sys.argv[1:], "submitted": stamp}) + "\n")
        print(f"SUBMITTED run {run_id} results {out}", flush=True)
        while True:
            r = db("jobs", "get-run", str(run_id), "-o", "json")
            if r["state"].get("life_cycle_state") in ("TERMINATED", "SKIPPED", "INTERNAL_ERROR"):
                break
            time.sleep(30)
        states = {t["task_key"]: t["state"].get("result_state") or t["state"].get("life_cycle_state") for t in r["tasks"]}
        for k in todo:
            try:
                res = json.loads(db("workspace", "export", f"{out}/{k}/results.json", "--format", "AUTO", parse=False))
            except Exception:
                res = None
            summary.append(summarize(k, res, states.get(k)))
    order = list(walks("", False))
    summary.sort(key=lambda s: order.index(s["walk"]))
    audit = subprocess.run([sys.executable, os.path.join(HERE, "notify_audit.py")] + (["--fix"] if a.write else []),
                           capture_output=True, text=True).stdout.strip().splitlines()
    audit_line = audit[-1] if audit else "notify_audit produced no output"
    hdr = f"| walk | rows | green | red | amber | first red reasons |\n|---|---|---|---|---|---|\n"
    md_rows = "".join(f"| {s['walk']} | {s['rows']} | {s['green']} | {s['red']} | {s['amber']} | {' / '.join(s['first_red'])} |\n" for s in summary)
    mode = "write" if a.write else "read-only"
    md = (f"# Walk suite {stamp} ({mode})\n\nApp {app}; session {a.session or '-'}; run {run_id}; results {out}\n\n{hdr}{md_rows}\n{audit_line}\n"
          + ("\n".join(audit[:-1]) + "\n" if len(audit) > 1 else ""))
    print(md)
    if todo:
        for name, content in (("suite_summary.json", json.dumps({"run_id": run_id, "app": app, "session": a.session, "mode": mode, "proof": proof,
                                                                   "walks": summary, "notify_audit": audit}, indent=1)), ("suite_summary.md", md)):
            p = f"/tmp/{name}.{os.getpid()}"
            open(p, "w").write(content)
            db("workspace", "import", f"{out}/{name}", "--file", p, "--format", "RAW", "--overwrite", parse=False)
            os.remove(p)
    sys.exit(1 if any(s["red"] for s in summary) or "0 subscribed" not in audit_line else 0)


if __name__ == "__main__":
    main()
