#!/usr/bin/env python3.11
"""REQ-339 "leave nothing behind" check after an uninstall (WS-CUJ-C C17/C18). READ ONLY: only get/list calls and SELECT-like SHOW statements.

python3.11 leave_nothing.py --app <appname> --usecases AI006UC006,AI006UC007 --session 1796675406462621738 \
  --schemas inspire_kinds_rc7._inspire_c47c_run1_ai006uc006,inspire_kinds_rc7._inspire_c47c_run1_ai006uc007 \
  --tables-like ai006uc006_s,ai006uc007_s [--app-expected absent|present] [--tables-schema inspire_kinds_rc7._inspire] [--extra-names "Name A,Name B"] [--out leave_nothing.json]

Expected after an uninstall: job, build jobs, pipeline, Genie space, alert and App are gone (the App stays only when --app-expected present, i.e. another
use case still shares it); result tables and their schemas STAY (REQ-339: "The result tables and the history are kept").
Exit 0 when every row is OK, 1 otherwise.
"""
import argparse
import json
import subprocess
import sys
import time

PROFILE = "my-uae"
WAREHOUSE = "0ece1cdc84e98661"


def cli(*a, stdin=None):
    """Run `databricks ... -p my-uae -o json`; return (parsed json or None, error text)."""
    cmd = ["databricks", *a, "-p", PROFILE]
    p = subprocess.run(cmd, capture_output=True, text=True, input=stdin, timeout=600)
    if p.returncode != 0:
        return None, (p.stderr or p.stdout).strip()[:300]
    try:
        return json.loads(p.stdout or "null"), ""
    except json.JSONDecodeError:
        return None, f"non-json output: {p.stdout[:120]}"


def paged(path, key, token="next_page_token"):
    items, tok = [], None
    while True:
        q = path + (("&" if "?" in path else "?") + f"page_token={tok}" if tok else "")
        d, err = cli("api", "get", q)
        if err:
            return None, err
        items += (d or {}).get(key, []) or []
        tok = (d or {}).get(token)
        if not tok:
            return items, ""


def sql(stmt):
    body = json.dumps({"warehouse_id": WAREHOUSE, "statement": stmt, "wait_timeout": "50s", "on_wait_timeout": "CONTINUE"})
    d, err = cli("api", "post", "/api/2.0/sql/statements", "--json", body)
    for _ in range(60):
        if err or not d:
            return None, err or "empty response"
        st = (d.get("status") or {}).get("state")
        if st == "SUCCEEDED":
            return (d.get("result") or {}).get("data_array", []) or [], ""
        if st in ("FAILED", "CANCELED", "CLOSED"):
            return None, ((d.get("status") or {}).get("error") or {}).get("message", st)[:300]
        time.sleep(3)
        d, err = cli("api", "get", f"/api/2.0/sql/statements/{d['statement_id']}")
    return None, "timed out"


def q(ident):  # quote one identifier part
    return "`" + ident.replace("`", "``") + "`"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--app", required=True)
    ap.add_argument("--usecases", required=True, help="comma list of use case ids, e.g. AI006UC006,AI006UC007")
    ap.add_argument("--session", default="")
    ap.add_argument("--schemas", default="", help="comma list of catalog.schema that must stay")
    ap.add_argument("--tables-like", default="", help="comma list of table name prefixes (a * is appended)")
    ap.add_argument("--tables-schema", default="inspire_kinds_rc7._inspire")
    ap.add_argument("--app-expected", choices=["absent", "present"], default="absent")
    ap.add_argument("--extra-names", default="", help="comma list of extra name fragments to match Genie spaces and alerts (use case names)")
    ap.add_argument("--out", default="leave_nothing.json")
    a = ap.parse_args()
    ucs = [u.strip() for u in a.usecases.split(",") if u.strip()]
    extra = [u.strip().lower() for u in a.extra_names.split(",") if u.strip()]
    terms = [u.lower() for u in ucs] + extra
    rows = []

    def add(resource, expected, found, ok, note=""):
        rows.append({"resource": resource, "expected": expected, "found": found, "status": "OK" if ok else "LEFT BEHIND", "note": note})

    # App
    d, err = cli("apps", "get", a.app, "-o", "json")
    gone = bool(err) and ("does not exist" in err.lower() or "not found" in err.lower() or "404" in err)
    if err and not gone:
        add(f"app {a.app}", f"{a.app_expected}", f"ERROR {err}", False, "could not read")
    else:
        found = "absent" if gone else f"present ({(d.get('compute_status') or {}).get('state') or d.get('app_status', {}).get('state', '?')})"
        add(f"app {a.app}", a.app_expected, found, (found == "absent") == (a.app_expected == "absent"))

    # Jobs: MVP job and build jobs of every version (names carry the use case id)
    jobs, err = cli("jobs", "list", "-o", "json")
    if err:
        add("jobs", "none", f"ERROR {err}", False)
    else:
        for u in ucs:
            hit = [f"{j['job_id']}:{j['settings']['name']}" for j in jobs or [] if u.lower() in (j.get("settings", {}).get("name", "").lower())
                   and (j["settings"]["name"].lower().startswith("go/inspire") or a.session in j["settings"]["name"])]
            add(f"jobs {u} (go/inspire - MVP - {u}, build jobs)", "none", f"{len(hit)} " + "; ".join(hit)[:200], not hit)

    # Pipelines
    for u in ucs:
        d, err = cli("pipelines", "list-pipelines", "--filter", f"name LIKE '%{u}%'", "-o", "json")
        hit = [f"{p.get('pipeline_id')}:{p.get('name')}" for p in d or []]
        add(f"pipelines {u}", "none", f"ERROR {err}" if err else f"{len(hit)} " + "; ".join(hit)[:200], not err and not hit)

    # Genie spaces (REST: the CLI list is paged the same way)
    spaces, err = paged("/api/2.0/genie/spaces?page_size=200", "spaces")
    for u in ucs:
        ts = [u.lower()] + extra
        hit = [f"{s.get('space_id')}:{s.get('title')}" for s in spaces or [] if any(t in f"{s.get('title', '')} {s.get('description', '')}".lower() for t in ts)]
        add(f"genie {u}", "none", f"ERROR {err}" if err else f"{len(hit)} " + "; ".join(hit)[:200], not err and not hit,
            "matches the id or --extra-names in title/description" if not err else "")

    # Alerts (legacy and v2 paths: either may be the one the App wrote)
    for path, key in (("/api/2.0/sql/alerts", "results"), ("/api/2.0/alerts", "alerts")):
        items, err = paged(path + "?page_size=100", key)
        for u in ucs:
            hit = [f"{x.get('id')}:{x.get('display_name') or x.get('name')}" for x in items or [] if any(t in (x.get("display_name") or x.get("name") or "").lower() for t in [u.lower()] + extra)]
            add(f"alerts {u} ({path})", "none", f"ERROR {err}" if err else f"{len(hit)} " + "; ".join(hit)[:200], not err and not hit)

    # Result tables and schemas: they STAY (REQ-339)
    for sch in [s.strip() for s in a.schemas.split(",") if s.strip()]:
        cat, _, name = sch.partition(".")
        data, err = sql(f"SHOW SCHEMAS IN {q(cat)} LIKE '{name}'")
        add(f"schema {sch}", "kept", f"ERROR {err}" if err else ("present" if data else "absent"), not err and bool(data), "result schema must stay" if not err and not data else "")
        data, err = sql(f"SHOW TABLES IN {q(cat)}.{q(name)}")
        add(f"tables in {sch}", "kept (>=1)", f"ERROR {err}" if err else f"{len(data)} tables", not err and len(data) > 0)
    tcat, _, tsch = a.tables_schema.partition(".")
    for pat in [t.strip() for t in a.tables_like.split(",") if t.strip()]:
        data, err = sql(f"SHOW TABLES IN {q(tcat)}.{q(tsch)} LIKE '{pat}*'")
        add(f"tables {a.tables_schema} like {pat}*", "kept (>=1)", f"ERROR {err}" if err else f"{len(data)}: " + ",".join(r[1] for r in data)[:160], not err and len(data) > 0)

    w = max(len(r["resource"]) for r in rows)
    print(f"{'resource'.ljust(w)} | expected after uninstall | found | status")
    for r in rows:
        print(f"{r['resource'].ljust(w)} | {r['expected']} | {r['found']} | {r['status']}{(' (' + r['note'] + ')') if r['note'] else ''}")
    json.dump({"app": a.app, "usecases": ucs, "session": a.session, "rows": rows, "all_ok": all(r["status"] == "OK" for r in rows)}, open(a.out, "w"), indent=1)
    return 0 if all(r["status"] == "OK" for r in rows) else 1


if __name__ == "__main__":
    sys.exit(main())
