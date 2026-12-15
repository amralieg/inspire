#!/usr/bin/env python3
"""REQ-634 T-DASH-01 (a): the published dashboard of one built use case exists and every dataset query returns a row.

Usage: python3 walk634dash_api.py --profile P --warehouse WID --inspire-schema CAT.SCHEMA --session ID --uc UCID
Reads dashboard_id from __inspire_implement, GETs the Lakeview dashboard and its published copy with the user's token
(profile token), runs each dataset query on the warehouse, prints one PASS/FAIL line per dataset and exit 1 on any FAIL.
Never prints the token.
"""
import argparse, configparser, json, os, sys, time, urllib.request


def call(host, tok, method, path, body=None):
    req = urllib.request.Request(host + path, method=method, headers={"Authorization": "Bearer " + tok, "Content-Type": "application/json"},
                                 data=json.dumps(body).encode() if body is not None else None)
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            return r.status, json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e:
        return e.code, {"error": e.read().decode()[:300]}


def sql(host, tok, wid, statement):
    st, j = call(host, tok, "POST", "/api/2.0/sql/statements", {"warehouse_id": wid, "statement": statement, "wait_timeout": "50s"})
    for _ in range(30):
        if j.get("status", {}).get("state") not in ("PENDING", "RUNNING"):
            break
        time.sleep(5)
        st, j = call(host, tok, "GET", "/api/2.0/sql/statements/" + j["statement_id"])
    return j


def dataset_sql(ds):
    return ds.get("query") or "\n".join(ds.get("queryLines") or [])


def main(argv):
    ap = argparse.ArgumentParser()
    ap.add_argument("--profile", required=True); ap.add_argument("--warehouse", required=True)
    ap.add_argument("--inspire-schema", required=True); ap.add_argument("--session", required=True); ap.add_argument("--uc", required=True)
    a = ap.parse_args(argv)
    cfg = configparser.ConfigParser(); cfg.read(os.path.expanduser("~/.databrickscfg"))
    host, tok = cfg[a.profile]["host"].rstrip("/"), cfg[a.profile]["token"]
    j = sql(host, tok, a.warehouse, f"select dashboard_id from {a.inspire_schema}.__inspire_implement where session_id={int(a.session)} and use_case_id='{a.uc}' and dashboard_id is not null order by updated_at desc limit 1")
    rows = j.get("result", {}).get("data_array") or []
    if not rows:
        print("FAIL no dashboard_id recorded for the use case"); return 1
    did = rows[0][0]
    fails = 0
    st, d = call(host, tok, "GET", f"/api/2.0/lakeview/dashboards/{did}")
    print(f"{'PASS' if st == 200 else 'FAIL'} dashboard {did} GET {st} lifecycle {d.get('lifecycle_state')}"); fails += st != 200
    st, p = call(host, tok, "GET", f"/api/2.0/lakeview/dashboards/{did}/published")
    print(f"{'PASS' if st == 200 else 'FAIL'} published copy GET {st}"); fails += st != 200
    datasets = (json.loads(d.get("serialized_dashboard") or "{}")).get("datasets") or []
    print(f"{'PASS' if datasets else 'FAIL'} datasets in the dashboard: {len(datasets)}"); fails += not datasets
    for ds in datasets:
        q = dataset_sql(ds)
        r = sql(host, tok, a.warehouse, f"select count(*) from ({q.rstrip().rstrip(';')}) as t")
        state, n = r.get("status", {}).get("state"), (r.get("result", {}).get("data_array") or [[None]])[0][0]
        ok = state == "SUCCEEDED" and n is not None and int(n) >= 1
        print(f"{'PASS' if ok else 'FAIL'} dataset {ds.get('name') or ds.get('displayName')} rows {n} state {state}"); fails += not ok
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
