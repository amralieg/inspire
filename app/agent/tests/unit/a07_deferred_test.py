"""A07 G6 (REQ-587, T-587-A-06, checks 10-12): a planned run whose tables were dropped or renamed since the plan was saved.

Before any scan the agent checks each planned table (core + context) with one metadata query per catalog, lists the missing ones as
"missing tables: <fqn, ...>" in the run log and the run facts, and scans the rest. With no core table left the run ends clean
(reason "none of the planned tables exist any more: <list>", plan status done, 0 use cases, 0 LLM calls). Neutral fixtures only.
"""
import json
import logging
import os
import sys
import types

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from a07_run_plan_test import PLAN_ID, _Spark, _good_plan, _obj, _row  # noqa: E402,F401
from v120_run_offline_smoke_test import quiet_root_logger  # noqa: E402,F401


class _CatalogSpark(_Spark):
    """The plan-table SELECT answers with the plan row; an information_schema listing answers only the tables in `existing`."""

    def __init__(self, plan_rows, existing):
        super().__init__(plan_rows)
        self.existing = {t.lower() for t in existing}
        self.listings = []

    def sql(self, text, args=None):
        flat = " ".join(str(text).split())
        if "information_schema" in flat:
            self.calls.append((flat, dict(args or {})))
            self.listings.append((flat, dict(args or {})))
            rows = [types.SimpleNamespace(table_catalog=c, table_schema=s, table_name=t, table_type="MANAGED")
                    for c, s, t in (n.split(".") for n in sorted(self.existing))]
            return types.SimpleNamespace(collect=lambda: rows)
        return super().sql(text, args)


def _plan_listings(spark):
    """The run-plan existence query: it selects the schema and table name of the planned tables (other code lists differently)."""
    return [c for c in spark.listings if "SELECT DISTINCT table_schema, table_name FROM" in c[0].replace("`", "")]


def _planned(agent_ns, tmp_path, plan, existing):
    obj = _obj(agent_ns, tmp_path, _row(plan))
    obj.spark = _CatalogSpark(_row(plan), existing)
    seen = []
    inner = obj._filter_business_tables

    def spy(cols, **kw):
        seen.append({c[2] for c in cols})
        return inner(cols, **kw)

    obj._filter_business_tables = spy
    obj.scanned = seen
    handler = _Capture()
    obj.logger.addHandler(handler)
    obj.log_lines = handler.lines
    return obj


class _Capture(logging.Handler):
    def __init__(self):
        super().__init__(logging.DEBUG)
        self.lines = []

    def emit(self, record):
        self.lines.append(record.getMessage())


PLAN = _good_plan(core_tables=["cat.sch.orders", "cat.sch.items"], context_tables=["cat.sch.stores"])


def test_missing_tables_are_listed_and_the_run_scans_the_rest(agent_ns, tmp_path, quiet_root_logger):
    """Check 10: items was dropped; it is listed, orders and stores are scanned."""
    obj = _planned(agent_ns, tmp_path, PLAN, ["cat.sch.orders", "cat.sch.stores"])
    obj.run()
    assert any("missing tables: cat.sch.items" in line for line in obj.log_lines)
    results = obj.final_inspire_results_json
    assert results["missing_tables"] == ["cat.sch.items"]
    assert "missing tables: cat.sch.items" in results["run_message"]
    assert obj.scanned and all("items" not in seen for seen in obj.scanned)
    assert any("orders" in seen for seen in obj.scanned) and obj.ai_agent.calls
    assert len(_plan_listings(obj.spark)) == 1, "one metadata query for all planned tables of one catalog"


def test_renamed_context_table_is_listed_too(agent_ns, tmp_path, quiet_root_logger):
    obj = _planned(agent_ns, tmp_path, PLAN, ["cat.sch.orders", "cat.sch.items", "cat.sch.stores_v2"])
    obj.run()
    assert obj.final_inspire_results_json["missing_tables"] == ["cat.sch.stores"]
    assert all("stores" not in seen for seen in obj.scanned)


def test_no_core_table_left_ends_clean_with_the_reason(agent_ns, tmp_path, quiet_root_logger):
    """Check 11: both core tables are gone (the context table is not enough)."""
    obj = _planned(agent_ns, tmp_path, PLAN, ["cat.sch.stores"])
    obj.run()
    obj.raise_if_empty_discovery()
    reason = "none of the planned tables exist any more: cat.sch.orders, cat.sch.items"
    assert any(reason in line for line in obj.log_lines)
    assert obj.final_inspire_results_json["run_end_reason"] == reason
    assert obj.atomic_writer.statuses == ["done"]
    assert obj.ai_agent.calls == [] and obj.scanned == []
    assert obj.recorded["tracking"] == [] and obj.discovered_use_case_count() == 0


def test_all_tables_present_lists_none_and_keeps_the_call_sequence(agent_ns, tmp_path, quiet_root_logger):
    """Check 12 (must-keep): nothing missing, nothing reported, same LLM call sequence as the same run with no plan."""
    planned = _planned(agent_ns, tmp_path / "a", PLAN, ["cat.sch.orders", "cat.sch.items", "cat.sch.stores"])
    planned.run()
    plain = _obj(agent_ns, tmp_path / "b", [], with_line=False)
    plain.run()
    assert not any("missing tables" in line for line in planned.log_lines)
    assert "missing_tables" not in planned.final_inspire_results_json
    assert "missing tables" not in json.dumps(planned.final_inspire_results_json.get("run_message", ""))
    assert [c[0] for c in planned.ai_agent.calls] == [c[0] for c in plain.ai_agent.calls]


def test_no_plan_runs_no_catalog_listing(agent_ns, tmp_path, quiet_root_logger):
    """Check 12 (must-keep): no plan, no existence query."""
    obj = _obj(agent_ns, tmp_path, [], with_line=False)
    obj.spark = _CatalogSpark([], [])
    obj.run()
    assert _plan_listings(obj.spark) == [] and obj.run_plan is None
    assert "missing_tables" not in obj.final_inspire_results_json
