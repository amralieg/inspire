"""A07 G5c (REQ-587 T-587-A-05, REQ-589): every __inspire_step row of a planned run carries result_json.plan_id.

Two planned runs of one session share session_id, so the App splits their rows by result_json.plan_id.
event_id stays the existing top-level column and is not copied into result_json.
"""
import json
import os
import sys

import pytest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from _agentload import fresh_agent_namespace

SESSION = 5551234


class _Logger:
    def __getattr__(self, name):
        return lambda *a, **k: None


@pytest.fixture(scope="module")
def ns():
    return fresh_agent_namespace()


def _plan(order, plan_id):
    return {"plan_version": 1, "plan_id": plan_id, "session_id": str(SESSION), "run_type": "Discover", "order": order,
            "domain": "Sales", "core_tables": ["cat.sch.orders"], "planned_at": "2026-11-29T10:00:00Z"}


def _writer(ns, plan):
    writer = ns["AtomicWriter"](spark=object(), logger=_Logger(), inspire_database="cat.inspire", session_id=SESSION,
                                widget_values={}, **({"run_plan": plan} if plan is not None else {}))
    writer._request_flush = lambda: None
    writer._start = os.path.getsize(writer._spool_path)  # the spool file persists across runs: read only this writer's rows
    return writer


def _rows(writer):
    with open(writer._spool_path, encoding="utf-8") as f:
        f.seek(writer._start)
        return [json.loads(line) for line in f if line.strip()]


def test_two_planned_runs_rows_carry_own_plan_id(ns):
    one, two = _writer(ns, _plan(1, "plan-a")), _writer(ns, _plan(2, "plan-b"))
    for k in range(3):
        one.emit_step("Stage", f"s{k}", status="started")
        two.emit_step("Stage", f"s{k}", status="started", result_json={"x": k})
    rows_one, rows_two = _rows(one), _rows(two)
    assert rows_one and rows_two
    assert all(r["result_json"].get("plan_id") == "plan-a" for r in rows_one)
    assert all(r["result_json"].get("plan_id") == "plan-b" for r in rows_two)
    ids = [r["event_id"] for r in rows_one + rows_two]
    assert len(ids) == len(set(ids))
    assert all("event_id" not in r["result_json"] for r in rows_one + rows_two)


def test_unplanned_run_rows_have_no_plan_id(ns):
    writer = _writer(ns, None)
    writer.emit_step("Stage", "s", status="started")
    writer.emit_step("Stage", "s", status="ended_success", result_json={"x": 1})
    rows = _rows(writer)
    assert rows and all("plan_id" not in r["result_json"] for r in rows)


def test_caller_set_plan_id_is_kept(ns):
    writer = _writer(ns, _plan(1, "plan-a"))
    writer.emit_step("Stage", "s", status="started", result_json={"plan_id": "caller-plan"})
    assert _rows(writer)[0]["result_json"]["plan_id"] == "caller-plan"
