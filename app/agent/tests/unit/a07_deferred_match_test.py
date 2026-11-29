"""A07 G6 (REQ-587, T-587-A-06, REQ-589): a planned Match run whose tables were dropped or renamed since the plan was saved.

The Match phase-one scan is filtered like the Discover scan: the planned tables that no longer exist are listed (run facts, warnings) and
left out of the scanned metadata; with no core table left the run ends clean (plan done, no LLM call). Neutral fixtures only.
"""
import json
import os
import sys
import types

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from c33_match_test import SCAN, _answers, _inputs, _inst, _Llm, _Loader, _Spark, restore_root_logger  # noqa: E402,F401


class _CatalogSpark(_Spark):
    """An information_schema listing answers only the tables in `existing`."""

    def __init__(self, tables, existing):
        super().__init__(tables)
        self.existing = {t.lower() for t in existing}

    def sql(self, statement, args=None):
        text = " ".join(str(statement).split())
        if "information_schema" in text:
            self.calls.append((text, dict(args or {})))
            rows = [types.SimpleNamespace(table_catalog=c, table_schema=s, table_name=t, table_type="MANAGED")
                    for c, s, t in (n.split(".") for n in sorted(self.existing))]
            return types.SimpleNamespace(collect=lambda: rows)
        return super().sql(statement, args)


class _Writer:
    def __init__(self):
        self.statuses = []

    def set_run_plan_status(self, status):
        self.statuses.append(status)


def _plan(core):
    return {"plan_id": "p1", "session_id": "5150", "core_tables": list(core), "context_tables": []}


def _planned(agent_ns, plan, existing, monkeypatch=None):
    spark = _CatalogSpark({"__inspire_match_input": _inputs()}, existing)
    llm = _Llm(_answers())
    inst = _inst(agent_ns, spark, "match", llm, _Loader(SCAN))
    inst.data_loader.metadata_unavailable_report = lambda: {"count": 0, "tables": []}
    inst.run_plan = plan
    inst.atomic_writer = _Writer()
    inst._upload_log_file = lambda: None
    inst.scanned = []
    original = inst._match_scan

    def spy():
        out = original()
        inst.scanned.append({f"{c[0]}.{c[1]}.{c[2]}" for c in out})
        return out

    inst._match_scan = spy
    return inst, spark, llm


def test_missing_planned_table_is_left_out_of_the_match_scan_and_listed(agent_ns, restore_root_logger):
    """(a) plan core {orders, customers}, customers dropped: no customers columns reach the scan or the prompt; it is listed."""
    inst, _spark, llm = _planned(agent_ns, _plan(["main.sales.orders", "main.sales.customers"]), ["main.sales.orders"])
    inst._run_match_mode()
    assert inst.scanned and all("main.sales.customers" not in seen for seen in inst.scanned)
    assert any("main.sales.orders" in seen for seen in inst.scanned)
    assert llm.calls and all("main.sales.customers" not in v.get("schema_markdown", "") for _p, v in llm.calls)
    inst._merge_run_outcome_into_results()
    assert inst.final_inspire_results_json["missing_tables"] == ["main.sales.customers"]


def test_no_core_table_left_ends_the_match_run_clean(agent_ns, restore_root_logger):
    """(b) both core tables are gone: no LLM call, no match row, plan status done, the reason is in the run facts."""
    inst, spark, llm = _planned(agent_ns, _plan(["main.sales.orders", "main.sales.customers"]), [])
    inst._run_match_mode()
    assert llm.calls == [] and inst.scanned == []
    assert inst.atomic_writer.statuses == ["done"]
    assert not spark.inserts("__inspire_match")
    assert inst.final_inspire_results_json["run_end_reason"] == (
        "none of the planned tables exist any more: main.sales.orders, main.sales.customers")


def test_all_planned_tables_present_changes_nothing(agent_ns, restore_root_logger):
    """Must-keep: nothing missing, the same scan and two reports as an unplanned run."""
    inst, _spark, llm = _planned(agent_ns, _plan(["main.sales.orders", "main.sales.customers"]),
                                 ["main.sales.orders", "main.sales.customers"])
    inst._run_match_mode()
    assert inst.scanned and {"main.sales.orders", "main.sales.customers"} <= inst.scanned[0]
    assert len(llm.calls) == 4 and getattr(inst, "run_plan_missing_tables", []) == []
    assert inst.atomic_writer.statuses == []


def test_unplanned_match_run_runs_no_catalog_listing(agent_ns, restore_root_logger):
    """Must-keep: no plan, no existence query."""
    inst, spark, _llm = _planned(agent_ns, None, [])
    inst._run_match_mode()
    assert not [t for t, _a in spark.calls if "information_schema" in t]
