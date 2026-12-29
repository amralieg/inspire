import json
import os
import subprocess
import sys

import pytest

REPORT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "docs", "inspire_usage_report.sql")
MARK = "-- 6. Use Cases: Assets and DBUs by Product"

SEED = r"""
import datetime as dt
tag = "dbx_inspire_ai_usecase_name"
now, old, today = dt.datetime.now(), dt.datetime(2020, 1, 1), dt.date.today()
seed = {
    "lakeflow_jobs": ("workspace_id STRING, job_id STRING, tags MAP<STRING,STRING>, change_time TIMESTAMP, delete_time TIMESTAMP", [
        ("w", "1", {tag: "ucA", "dbx_inspire_ai_app_id": "appA", "dbx_inspire_ai_genie_space_id": "gA"}, now, None),
        ("w", "2", {tag: "ucB"}, now, None)]),
    "billing_usage": ("workspace_id STRING, cloud STRING, sku_name STRING, usage_unit STRING, usage_start_time TIMESTAMP, usage_date DATE, "
                      "usage_quantity DOUBLE, billing_origin_product STRING, usage_metadata STRUCT<job_id:STRING,app_id:STRING,project_id:STRING,warehouse_id:STRING>", [
        ("w", "aws", "s", "DBU", now, today, 10.0, "JOBS", ("1", None, None, None)),
        ("w", "aws", "s", "DBU", now, today, 100.0, "SQL", (None, None, None, "wh"))]),
    "list_prices": ("sku_name STRING, cloud STRING, usage_unit STRING, price_start_time TIMESTAMP, price_end_time TIMESTAMP, pricing STRUCT<`default`:DOUBLE>", [
        ("s", "aws", "DBU", old, None, (0.5,))]),
    "query_history": ("workspace_id STRING, compute STRUCT<type:STRING,warehouse_id:STRING>, start_time TIMESTAMP, total_duration_ms BIGINT, query_tags MAP<STRING,STRING>", [
        ("w", ("WAREHOUSE", "wh"), now, 300, {tag: "ucA"}),
        ("w", ("WAREHOUSE", "wh"), now, 100, {tag: "ucB"})]),
}
for name, (schema, rows) in seed.items():
    spark.createDataFrame(rows, schema).createOrReplaceTempView(name)
out = {r["usecase"]: r.asDict() for r in spark.sql(stmt).collect()}
"""

RUNNER = """
import json, sys
from pyspark.sql import SparkSession
spark = SparkSession.getActiveSession() or SparkSession.builder.getOrCreate()
stmt = sys.argv[1]
""" + SEED + """
print(json.dumps(out))
"""


def _s6():
    sql = open(REPORT, encoding="utf-8").read()
    assert MARK in sql
    body = "-- 6." + sql.split(MARK, 1)[1]
    return "\n".join(l for l in body.splitlines() if not l.startswith("--")).strip().rstrip(";").replace("main.centralized_system_tables.", "")


def test_statement_six_counts_every_deployed_asset_kind_per_use_case_including_genie():
    pytest.importorskip("pyspark")
    from pyspark.sql import SparkSession
    spark = SparkSession.getActiveSession()
    if spark is None:
        try:
            from databricks.connect import DatabricksSession
            spark = DatabricksSession.builder.getOrCreate()
        except Exception as e:
            spark, why = None, repr(e)[:300]
    if spark is not None:
        ns = {"spark": spark, "stmt": _s6()}
        exec(SEED, ns)
        out = ns["out"]
    else:
        run = subprocess.run([sys.executable, "-c", RUNNER, _s6()], capture_output=True, text=True, timeout=600)
        if "INVALID_CONNECT_URL" in run.stderr or "master URL" in run.stderr:
            assert False, ("no Spark session reachable: %s | %s" % (locals().get("why"), run.stderr[-200:]))
        assert run.returncode == 0, run.stderr[-1500:]
        out = json.loads(run.stdout.strip().splitlines()[-1])
    a, b = out["ucA"], out["ucB"]
    assert (a["jobs"], a["apps"], a["genie_spaces"]) == (1, 1, 1), a
    assert (b["jobs"], b["apps"], b["genie_spaces"]) == (1, 0, 0), b
    assert (a["total_usd_dbus"], a["warehouse_usd_dbus"], b["warehouse_usd_dbus"]) == (42.5, 37.5, 12.5), (a, b)
