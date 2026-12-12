"""REQ-757-c27: a shared SQL warehouse is charged to a use case by its share of the warehouse's tagged query time, never the whole warehouse."""
import os
import re

REPORT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "docs", "inspire_usage_report.sql")


def _statement_5():
    sql = open(REPORT, encoding="utf-8").read()
    return sql[sql.index("-- 5. ATTRIBUTED BY QUERY DURATION"):]


def test_a_shared_warehouse_is_charged_by_the_tagged_query_time_share_of_its_billed_dbus():
    s5 = _statement_5()
    assert re.search(r"w\.dbu\s*\*\s*a\.ms\s*/\s*nullif\(t\.ms,\s*0\),\s*2\)\s+AS app_attributed_warehouse_dbu", s5)
    # the denominator is every statement on that warehouse, not only the tagged ones
    wh_ms = s5[s5.index("wh_ms AS"):s5.index("wh_dbu AS")]
    assert "dbx_inspire_ai_app_name" not in wh_ms and "JOIN app_warehouses" in wh_ms


def test_the_whole_warehouse_figure_is_labelled_as_all_workloads_never_as_the_use_case_total():
    sql = open(REPORT, encoding="utf-8").read()
    assert "shared_warehouse_dbu_all_workloads" in sql and "warehouse_dbu_all_workloads" in _statement_5()
