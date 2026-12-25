"""REQ-757-c27: statement 6 runs on a serverless SQL warehouse over seeded tables and charges each use case its share of a shared warehouse."""
import json
import os
import subprocess

import pytest

REPORT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "docs", "inspire_usage_report.sql")


@pytest.mark.skipif(not os.environ.get("INSPIRE_S6_PROFILE") or not os.environ.get("INSPIRE_S6_WAREHOUSE"),
                    reason="needs INSPIRE_S6_PROFILE and INSPIRE_S6_WAREHOUSE (a my-* profile and its serverless warehouse id)")
def test_statement_six_runs_on_a_warehouse_and_charges_each_use_case_its_share():
    profile, wh = os.environ["INSPIRE_S6_PROFILE"], os.environ["INSPIRE_S6_WAREHOUSE"]
    sql = open(REPORT, encoding="utf-8").read()
    MARK = "-- 6. Use Cases: Assets and DBUs by Product"
    assert MARK in sql, "statement 6 is missing"
    s6 = "\n".join(l for l in ("-- 6." + sql.split(MARK, 1)[1]).splitlines() if not l.lstrip().startswith("--")).strip().rstrip(";")
    s6 = s6.replace("main.centralized_system_tables.", "")
    T = "'dbx_inspire_ai_usecase_name'"
    N = "CAST(NULL AS STRING)"
    def md(j="NULL", a="NULL", w="NULL"):
        f = lambda v: N if v == "NULL" else f"'{v}'"
        return f"named_struct('job_id',{f(j)},'app_id',{f(a)},'project_id',{N},'warehouse_id',{f(w)})"
    seed = f"""lakeflow_jobs AS (SELECT * FROM VALUES
     ('w','1',map({T},'ucA','dbx_inspire_ai_app_id','appA'),current_timestamp(),CAST(NULL AS TIMESTAMP)),
     ('w','2',map({T},'ucB'),current_timestamp(),CAST(NULL AS TIMESTAMP)),
     ('w','3',map('other','x'),current_timestamp(),CAST(NULL AS TIMESTAMP)) AS t(workspace_id,job_id,tags,change_time,delete_time)),
    billing_usage AS (SELECT * FROM VALUES
     ('w','aws','s','DBU',current_timestamp(),current_date(),10.0D,'JOBS',{md(j='1')}),
     ('w','aws','s','DBU',current_timestamp(),current_date(),20.0D,'JOBS',{md(j='2')}),
     ('w','aws','s','DBU',current_timestamp(),current_date(),4.0D,'APPS',{md(a='appA')}),
     ('w','aws','s','DBU',current_timestamp(),current_date(),100.0D,'SQL',{md(w='wh')})
     AS t(workspace_id,cloud,sku_name,usage_unit,usage_start_time,usage_date,usage_quantity,billing_origin_product,usage_metadata)),
    list_prices AS (SELECT * FROM VALUES ('s','aws','DBU',TIMESTAMP'2020-01-01',CAST(NULL AS TIMESTAMP),named_struct('default',0.5D))
     AS t(sku_name,cloud,usage_unit,price_start_time,price_end_time,pricing)),
    query_history AS (SELECT * FROM VALUES
     ('w',named_struct('type','WAREHOUSE','warehouse_id','wh'),current_timestamp(),300L,map({T},'ucA')),
     ('w',named_struct('type','WAREHOUSE','warehouse_id','wh'),current_timestamp(),100L,map({T},'ucB')),
     ('w',named_struct('type','WAREHOUSE','warehouse_id','wh'),current_timestamp(),600L,map('none','x'))
     AS t(workspace_id,compute,start_time,total_duration_ms,query_tags))"""
    assert s6.startswith("WITH "), s6[:40]
    stmt = "WITH " + seed + ",\n" + s6[5:]
    body = json.dumps({"warehouse_id": wh, "statement": stmt, "wait_timeout": "50s", "disposition": "INLINE", "format": "JSON_ARRAY"})
    r = json.loads(subprocess.run(["databricks", "-p", profile, "api", "post", "/api/2.0/sql/statements", "--json", body], capture_output=True, text=True).stdout)
    print("statement_id", r.get("statement_id"))
    assert r["status"]["state"] == "SUCCEEDED", json.dumps(r["status"])[:600]
    cols = [c["name"] for c in r["manifest"]["schema"]["columns"]]
    rows = {dict(zip(cols, x))["usecase"]: dict(zip(cols, x)) for x in r["result"].get("data_array", [])}
    g = lambda u, c: float(rows[u][c] or 0)
    want = {("ucA", "job_usd_dbus"): 5, ("ucA", "app_usd_dbus"): 2, ("ucA", "warehouse_usd_dbus"): 15, ("ucA", "total_usd_dbus"): 22,
            ("ucB", "job_usd_dbus"): 10, ("ucB", "warehouse_usd_dbus"): 5, ("ucB", "total_usd_dbus"): 15}
    bad = [(k, g(*k)) for k, v in want.items() if set(rows) != {"ucA", "ucB"} or abs(g(*k) - v) > 1e-6]
    assert set(rows) == {"ucA", "ucB"} and not bad, (sorted(rows), bad)
