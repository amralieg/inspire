import itertools
import os
import re
import sys

import pytest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _agentload import load_agent_namespace  # noqa: E402
from v120_genie_support import build_inspire, make_uc  # noqa: E402
from v120_launcher_fix_test import cap_sdk  # noqa: E402,F401
from v192_job_asset_tags_test import JOB_TAG_VALUE, VERSION_KEY, _Api, _TagJobs, _launch, _tagger  # noqa: E402

REPORT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "docs", "inspire_usage_report.sql")
APPS = {
    "none": None,
    "delta": {"state": "ready", "backend": "delta", "app_id": "app-d"},
    "lakebase": {"state": "ready", "backend": "lakebase", "app_id": "app-l"},
    "hosted": {"state": "ready", "placement": "inspire", "backend": "lakebase", "app_id": "app-h"},
}
COMBOS = list(itertools.product(APPS, (False, True), (False, True), (False, True), (False, True)))


@pytest.fixture(scope="module")
def ns():
    return load_agent_namespace()


def _case(app_name, dashboard, genie, alert, endpoint):
    assets, status = {}, {}
    app = APPS[app_name]
    if app:
        assets["app"] = "churn-desk"
        status["app"] = dict(app)
    if dashboard:
        assets["dashboard"], status["dashboard"] = "d1", {"state": "ready"}
    if genie:
        assets["genie_space"], status["genie_space"] = "g1", {"state": "ready"}
    if alert:
        assets["alert"], status["alert"] = "a1", {"state": "ready", "digest_id": "dg1"}
    if endpoint:
        status["ai_reasoning"] = {"state": "ready"}
    return assets, status, ("databricks-claude-sonnet" if endpoint else "")


def _expected(app_name, dashboard, genie, alert, endpoint):
    app = APPS[app_name]
    kinds = []
    if app and app.get("placement") != "inspire":
        kinds.append("app")
    if genie:
        kinds.append("genie")
    if dashboard:
        kinds.append("dashboard")
    if alert:
        kinds.append("alert")
    if endpoint:
        kinds.append("agent_endpoint")
    if app and app["backend"] == "lakebase":
        kinds.append("lakebase")
    warehouses = (["wh-app"] if app else []) + (["wh-cfg"] if dashboard or genie or alert else [])
    return {
        "assets": set(kinds),
        "warehouses": warehouses,
        "backend": app["backend"] if app else None,
    }


@pytest.mark.parametrize("app_name,dashboard,genie,alert,endpoint", COMBOS)
def test_every_asset_combination_names_its_assets_warehouses_and_backend(ns, app_name, dashboard, genie, alert, endpoint):
    assets, status, endpoint_name = _case(app_name, dashboard, genie, alert, endpoint)
    tags = ns["implement_asset_tags"](assets, status, endpoint_name, warehouse="wh-cfg", app_warehouse="wh-app")
    want = _expected(app_name, dashboard, genie, alert, endpoint)
    assert set(tags) <= set(ns["JobLauncher"].ASSET_TAG_KEYS)
    assert set(tags.get("dbx_inspire_ai_assets", "").split(" ")) - {""} == want["assets"]
    assert tags.get("dbx_inspire_ai_warehouse_id", "").split(" ") == want["warehouses"] if want["warehouses"] else "dbx_inspire_ai_warehouse_id" not in tags
    assert tags.get("dbx_inspire_ai_backend") == want["backend"]
    assert all(JOB_TAG_VALUE.fullmatch(v) and len(v) <= 255 for v in tags.values())


@pytest.mark.parametrize("app_name,dashboard,genie,alert,endpoint", COMBOS)
def test_the_update_payload_carries_the_same_tags_for_every_combination(ns, app_name, dashboard, genie, alert, endpoint):
    assets, status, endpoint_name = _case(app_name, dashboard, genie, alert, endpoint)
    api = _Api({"team": "growth"}, app={"id": "app-x"})
    _tagger(ns, api)._implement_tag_job_assets("N01-U01", 77, assets, status, endpoint_name, "wh-cfg", "wh-app")
    want = _expected(app_name, dashboard, genie, alert, endpoint)
    updates = api.updates()
    if not (want["assets"] or want["warehouses"] or want["backend"]):
        assert updates == []
        return
    [update] = updates
    tags = update["new_settings"]["tags"]
    assert tags["team"] == "growth"
    assert set(tags.get("dbx_inspire_ai_assets", "").split(" ")) - {""} == want["assets"]
    assert tags.get("dbx_inspire_ai_backend") == want["backend"]
    assert ("dbx_inspire_ai_warehouse_id" in tags) == bool(want["warehouses"])


def test_a_rebuild_that_deletes_the_dashboard_removes_its_tag_and_the_warehouse_it_alone_used(ns):
    api = _Api({"team": "growth"}, app={"id": "app-x"})
    inst = _tagger(ns, api)
    first = ({"dashboard": "d1", "app": "churn-desk"}, {"dashboard": {"state": "ready"}, "app": {"state": "ready", "backend": "delta"}})
    inst._implement_tag_job_assets("N01-U01", 77, first[0], first[1], "", "wh-cfg", "wh-app")
    [built] = api.updates()
    assert built["new_settings"]["tags"]["dbx_inspire_ai_dashboard_id"] == "d1"
    assert built["new_settings"]["tags"]["dbx_inspire_ai_warehouse_id"] == "wh-app wh-cfg"
    api.tags = dict(built["new_settings"]["tags"])
    rebuilt = ({"app": "churn-desk"}, {"app": {"state": "ready", "backend": "delta"}})
    _tagger(ns, api)._implement_tag_job_assets("N01-U01", 77, rebuilt[0], rebuilt[1], "", "wh-cfg", "wh-app")
    [after] = api.updates()[1:]
    assert "dbx_inspire_ai_dashboard_id" not in after["new_settings"]["tags"]
    assert after["new_settings"]["tags"]["dbx_inspire_ai_warehouse_id"] == "wh-app"
    assert after["fields_to_remove"] == ["tags"]


def test_the_mvp_job_is_created_with_the_identity_and_run_tags_of_its_build(ns, cap_sdk):
    inst = build_inspire(ns)
    spec = inst._genie_notebook_spec(make_uc())
    run_tags = inst._implement_tags(spec, (4242, "N01-U01", 2), "/Workspace/nb/dbx_inspire_ai_agent")
    cap_sdk["jobs"] = jobs = _TagJobs({})
    jobs.existing_job_id = None
    assert _launch(ns, run_tags)["success"] is True
    [created] = jobs.settings
    assert created.tags["dbx_inspire_ai_business"] == "Acme"
    assert created.tags["dbx_inspire_ai_session_id"] == "4242" and created.tags["dbx_inspire_ai_usecase_id"] == "N01-U01"
    assert created.tags["dbx_inspire_ai_run_type"] == "implement" and created.tags[VERSION_KEY] == ns["__AGENT_VERSION__"]
    assert not set(created.tags) & set(ns["JobLauncher"].ASSET_TAG_KEYS)


def test_discovery_and_mvp_identity_tags_come_from_one_builder(ns):
    version = ns["__AGENT_VERSION__"]
    identity = ns["inspire_identity_tags"]("Acme", 4242, "Inspire App")
    assert identity == {"dbx_inspire_ai_business": "Acme", "dbx_inspire_ai_session": "4242", "dbx_inspire_ai_session_id": "4242",
                        "dbx_inspire_ai_launcher_source": "Inspire App", VERSION_KEY: version, "inspire_version": version}
    spec = build_inspire(ns)._genie_notebook_spec(make_uc())
    assert spec["job_tags"].items() >= ns["inspire_identity_tags"]("Acme", 4242, "Inspire Notebook").items()


def test_the_report_reads_only_tag_keys_the_job_writer_sets(ns):
    sql = open(REPORT, encoding="utf-8").read()
    read_keys = set(re.findall(r"dbx_inspire_ai_[a-z_]+", sql))
    produced = set(ns["JobLauncher"].ASSET_TAG_KEYS) | set(ns["JobLauncher"].TAG_PRIORITY) | {VERSION_KEY}
    assert read_keys and read_keys <= produced, read_keys - produced


def test_the_report_reads_the_centralized_tables_by_the_ids_inspire_tags_and_says_what_is_not_attributable():
    sql = open(REPORT, encoding="utf-8").read()
    for table in ("main.centralized_system_tables.lakeflow_jobs", "main.centralized_system_tables.billing_usage", "main.certified.workspaces_latest"):
        assert table in sql
    assert "usage_metadata.project_id" in sql and "usage_metadata.app_id" in sql and "usage_metadata.warehouse_id" in sql
    assert "EXACT" in sql and "ATTRIBUTED BY QUERY DURATION" in sql and "unattributed" in sql
    assert "tags[" not in sql, "a missing map key must read as NULL through try_element_at, never raise"


def _statement_six():
    sql = open(REPORT, encoding="utf-8").read()
    assert "-- 6. Use Cases: Assets and DBUs by Product" in sql, "REQ-757-c27: the per-use-case table is missing"
    return sql.split("-- 6. Use Cases: Assets and DBUs by Product", 1)[1]


def test_the_use_case_table_prices_every_product_in_dollar_dbus_with_a_total_column():
    s6 = _statement_six()
    assert "billing_list_prices" in s6 or "list_prices" in s6, "amounts must be $DBUs (usage_quantity x list price), not raw DBUs"
    for column in ("job_usd_dbus", "app_usd_dbus", "lakebase_usd_dbus", "warehouse_usd_dbus", "total_usd_dbus"):
        assert re.search(rf"\bAS {column}\b", s6), column
    assert not re.search(r"\bAS \w*_dbu\b", s6), "no column may stay in raw DBUs"


def test_the_use_case_table_charges_a_shared_warehouse_by_the_use_cases_share_of_tagged_query_time():
    s6 = _statement_six()
    assert "dbx_inspire_ai_usecase_name" in s6 and "query_history" in s6
    assert "total_duration_ms" in s6 and "nullif(" in s6, "share = use case duration / all duration on the warehouse, never the whole warehouse"
    assert "warehouse_usd_dbus" in s6 and "ms /" in s6.replace("\n", " ")


_SPARK_RUNNER = r"""
import datetime as dt, json, sys
from pyspark.sql import SparkSession
stmt, warehouse_dir = sys.argv[1], sys.argv[2]
spark = SparkSession.getActiveSession()
if spark is None:
    try:
        spark = SparkSession.builder.getOrCreate()
    except Exception as e:
        print("NO_SPARK_SESSION", type(e).__name__)
        sys.exit(77)
tag = "dbx_inspire_ai_usecase_name"
now, old, today = dt.datetime.now(), dt.datetime(2020, 1, 1), dt.date.today()
seed = {
    "lakeflow_jobs": ("workspace_id STRING, job_id STRING, tags MAP<STRING,STRING>, change_time TIMESTAMP, delete_time TIMESTAMP", [
        ("w", "1", {tag: "ucA", "dbx_inspire_ai_app_id": "appA"}, now, None),
        ("w", "2", {tag: "ucB"}, now, None),
        ("w", "3", {"other": "x"}, now, None)]),
    "billing_usage": ("workspace_id STRING, cloud STRING, sku_name STRING, usage_unit STRING, usage_start_time TIMESTAMP, usage_date DATE, "
                      "usage_quantity DOUBLE, billing_origin_product STRING, usage_metadata STRUCT<job_id:STRING,app_id:STRING,project_id:STRING,warehouse_id:STRING>", [
        ("w", "aws", "s", "DBU", now, today, 10.0, "JOBS", ("1", None, None, None)),
        ("w", "aws", "s", "DBU", now, today, 20.0, "JOBS", ("2", None, None, None)),
        ("w", "aws", "s", "DBU", now, today, 4.0, "APPS", (None, "appA", None, None)),
        ("w", "aws", "s", "DBU", now, today, 100.0, "SQL", (None, None, None, "wh"))]),
    "list_prices": ("sku_name STRING, cloud STRING, usage_unit STRING, price_start_time TIMESTAMP, price_end_time TIMESTAMP, pricing STRUCT<`default`:DOUBLE>", [
        ("s", "aws", "DBU", old, None, (0.5,))]),
    "query_history": ("workspace_id STRING, compute STRUCT<type:STRING,warehouse_id:STRING>, start_time TIMESTAMP, total_duration_ms BIGINT, query_tags MAP<STRING,STRING>", [
        ("w", ("WAREHOUSE", "wh"), now, 300, {tag: "ucA"}),
        ("w", ("WAREHOUSE", "wh"), now, 100, {tag: "ucB"}),
        ("w", ("WAREHOUSE", "wh"), now, 600, {})]),
}
for name, (schema, rows) in seed.items():
    spark.createDataFrame(rows, schema).createOrReplaceTempView(name)
print(json.dumps({r["usecase"]: r.asDict() for r in spark.sql(stmt).collect()}))
spark.stop()
"""


def test_the_use_case_table_executes_and_charges_each_use_case_its_share_of_a_shared_warehouse(tmp_path):
    """REQ-757-c27: run statement 6 itself (Spark SQL, in a subprocess: the agent loader stubs pyspark here) on seeded tables."""
    import json
    import subprocess

    if subprocess.run([sys.executable, "-c", "import pyspark"], capture_output=True).returncode != 0:
        pytest.skip("pyspark is not installed")
    stmt = "\n".join(line for line in ("-- 6." + _statement_six()).splitlines() if not line.startswith("--")).strip().rstrip(";")
    stmt = stmt.replace("main.centralized_system_tables.", "")
    run = subprocess.run([sys.executable, "-c", _SPARK_RUNNER, stmt, str(tmp_path)], capture_output=True, text=True, timeout=300)
    if run.returncode == 77:
        pytest.skip("no Spark session is reachable from a test subprocess on serverless (Databricks Connect only)")
    assert run.returncode == 0, run.stderr[-2000:]
    out = json.loads(run.stdout.strip().splitlines()[-1])
    assert set(out) == {"ucA", "ucB"}, out
    a, b = out["ucA"], out["ucB"]
    assert (a["job_usd_dbus"], a["app_usd_dbus"], a["warehouse_usd_dbus"], a["total_usd_dbus"]) == (5.0, 2.0, 15.0, 22.0)
    assert (b["job_usd_dbus"], b["warehouse_usd_dbus"], b["total_usd_dbus"]) == (10.0, 5.0, 15.0)


def test_the_use_case_table_counts_genie_spaces_as_assets_and_charges_them_through_the_warehouse_not_a_dbu_column():
    s6 = _statement_six()
    assert re.search(r"\bAS genie_spaces\b", s6), "Genie spaces are counted per use case"
    assert "'genie', try_element_at(tags, 'dbx_inspire_ai_genie_space_id')" in s6, "counted from the tag the job writer sets"
    final = s6[s6.rindex("SELECT coalesce(e.workspace_id"):]
    assert not re.search(r"genie\w*_usd_dbus", final), "a Genie space has no DBUs of its own: its queries are charged to the shared warehouse by share"
    assert re.search(r"\bAS total_usd_dbus\b", final) and "ORDER BY total_usd_dbus DESC" in final, "the $DBUs Total column orders the table"
    parts = final[final.index("round(coalesce(e.job_usd_dbus"):final.index("AS total_usd_dbus")]
    for column in ("job_usd_dbus", "app_usd_dbus", "lakebase_usd_dbus", "warehouse_usd_dbus"):
        assert column in parts, f"{column} is in the total"
