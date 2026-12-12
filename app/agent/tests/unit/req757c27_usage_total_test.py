"""REQ-757-c27: the per-account usage statement (statement 1) must carry a total column and charge a shared
SQL warehouse by the tagged-query share, not the whole warehouse. Text pin: the report is SQL for a workspace
we cannot run here, so this reads statement 1 and checks the pieces are present and wired together."""
import os
import re

REPORT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "docs", "inspire_usage_report.sql")


def _statement_one():
    sql = open(REPORT, encoding="utf-8").read()
    return sql.split("-- 1.", 1)[1].split("-- 2.", 1)[0]


def test_statement_one_apportions_a_shared_warehouse_by_tagged_query_share():
    s = _statement_one()
    assert "main.centralized_system_tables.query_history" in s
    assert "dbx_inspire_ai_app_name" in s
    m = re.search(r"AS\s+shared_warehouse_dbu_share", s)
    assert m, "an apportioned shared-warehouse column is missing"
    expr = s[: m.start()].rsplit("SUM(", 1)[1]
    assert "tagged_ms" in expr and "all_ms" in expr, "the warehouse DBUs must be multiplied by tagged_ms / all_ms"


def test_statement_one_has_a_total_that_adds_every_exact_part_and_the_share_but_not_the_whole_warehouse():
    s = _statement_one()
    m = re.search(r"round\((coalesce.*?),\s*2\)\s+AS\s+total_dbu\b", s, re.S)
    assert m, "total_dbu column is missing"
    parts = m.group(1)
    for col in ("discover_job_dbu", "mvp_job_dbu", "app_dbu", "lakebase_dbu", "shared_warehouse_dbu_share"):
        assert col in parts, col
    assert not re.search(r"\bshared_warehouse_dbu\b", parts), "the whole-warehouse figure must not enter the total"
    assert "all_workloads" in s, "the whole-warehouse figure stays, labelled as all workloads"
