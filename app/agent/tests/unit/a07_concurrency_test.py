"""A07 G5 (REQ-587, T-587-A-05): two planned runs of one session never collide.

Fail-first acceptance tests; the builder never edits them (except to fix a bug in the test itself).

A run launched from the wizard carries its plan dict (plan_id, session_id, order, ...). Two such runs of one session may be
live at once. The rules:
  1. ids: a planned run numbers its use cases AI{run_seq:03d}UC{k:03d} (REQ-811), so each run owns its AI number; the tracking-table swap of
     a run (`replaceWhere`) is scoped to its own ids and its staging table name is its own.
  2. session rows: a planned run never deletes, merges over or overwrites the session row (insert-if-missing only, then
     last_updated); its own status lives in __inspire_run_plans, written only WHERE plan_id = its own.
  3. artifacts: the output folder and the spool files of a planned run are distinct per plan.
  4. status: one run done and one failed leaves exactly that in the plan store.
  5. a run with no plan behaves exactly as before.
"""
import os
import re
import sys

import types

import pytest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from _agentload import fresh_agent_namespace

PLAN_TABLE = "__inspire_run_plans"
SESSION = "5551234"


def _plan(order, plan_id):
    return {"plan_version": 1, "plan_id": plan_id, "session_id": SESSION, "run_type": "Discover", "order": order,
            "domain": "Sales", "core_tables": ["cat.sch.orders"], "planned_at": "2026-11-29T10:00:00Z"}


@pytest.fixture(scope="module")
def ns():
    return fresh_agent_namespace()


class _Rows:
    def collect(self):
        return []


class _FakeSpark:
    """One shared store: every SQL string in order, plus the plan rows the App seeded as 'planned'."""

    def __init__(self):
        self.statements = []
        self.plans = {}

    def seed(self, plan_id):
        self.plans[plan_id] = {"status": "planned", "job_run_id": None}

    def sql(self, sql, *args, **kwargs):
        self.statements.append(str(sql))
        if PLAN_TABLE in sql and re.match(r"\s*UPDATE", sql):
            plan_id = re.search(r"WHERE plan_id = '([^']*)'", sql).group(1)
            row = self.plans[plan_id]
            row["status"] = re.search(r"status = '(\w+)'", sql).group(1)
            job = re.search(r"job_run_id = (\d+)", sql)
            if job:
                row["job_run_id"] = int(job.group(1))
        return _Rows()


class _Logger:
    def __getattr__(self, name):
        return lambda *a, **k: None


def _writer(ns, spark, plan, job_run_id):
    writer = ns["AtomicWriter"](spark=spark, logger=_Logger(), inspire_database="cat.inspire", session_id=int(SESSION),
                                widget_values={}, **({"run_plan": plan} if plan is not None else {}))
    writer._ensure_tables = lambda: None
    writer._session_row_exists = lambda: True
    writer.job_run_id = job_run_id
    return writer


def _inspire(ns, plan):
    cls = ns["DatabricksInspire"]
    obj = cls.__new__(cls)
    obj.logger = _Logger()
    if plan is not None:
        obj.run_plan = plan
    # REQ-811: the run number comes from the writer's run-seq claim; the plan order stands in for it here
    obj.atomic_writer = types.SimpleNamespace(claim_run_seq=lambda: plan["order"] if plan else 1)
    return obj


def _candidates():
    return [{"No": "AI-P1_1-U1", "Business Domain": "Sales", "Priority": 1.0},
            {"No": "AI-P1_1-U2", "Business Domain": "Sales", "Priority": 2.0},
            {"No": "AI-P1_2-U1", "Business Domain": "Ops", "Priority": 3.0}]


def test_check1_interleaved_runs_number_disjoint_ids(ns):
    one, two = _inspire(ns, _plan(1, "plan-a")), _inspire(ns, _plan(2, "plan-b"))
    ids_one, ids_two = [], []
    for step in range(2):  # alternate the steps of the two runs
        ids_one += [u["No"] for u in one._assign_provisional_ids(_candidates())]
        ids_two += [u["No"] for u in two._assign_provisional_ids(_candidates())]
    ids_one += [u["No"] for u in one._finalize_portfolio_order(_candidates())]
    ids_two += [u["No"] for u in two._finalize_portfolio_order(_candidates())]
    assert ids_one and ids_two
    assert all(i.startswith("AI001UC") for i in ids_one), ids_one
    assert all(i.startswith("AI002UC") for i in ids_two), ids_two
    assert not set(ids_one) & set(ids_two)
    assert [u["No"] for u in one._finalize_portfolio_order(_candidates())] == ["AI001UC001", "AI001UC002", "AI001UC003"]


def test_check1_tracking_swap_is_scoped_to_the_run_own_ids_and_stage_table(ns):
    one, two = _inspire(ns, _plan(1, "plan-a")), _inspire(ns, _plan(2, "plan-b"))
    pred_one, pred_two = one._tracking_replace_predicate(int(SESSION)), two._tracking_replace_predicate(int(SESSION))
    assert pred_one != pred_two
    table = [{"session_id": int(SESSION), "id": i} for i in ("AI001UC001", "AI001UC002", "AI002UC001", "AI002UC002")]

    def matches(pred, row):
        like = re.search(r"id LIKE '([^']*)'", pred)
        ok = f"session_id = {row['session_id']}" in pred
        return ok and (like is None or re.fullmatch(like.group(1).replace("%", ".*"), row["id"]) is not None)

    assert [r["id"] for r in table if matches(pred_one, r)] == ["AI001UC001", "AI001UC002"], "run 1 may replace only its own rows"
    assert [r["id"] for r in table if matches(pred_two, r)] == ["AI002UC001", "AI002UC002"]
    assert one._tracking_stage_suffix() != two._tracking_stage_suffix()


def test_check2_planned_runs_never_overwrite_the_session_row(ns):
    spark = _FakeSpark()
    spark.seed("plan-a")
    spark.seed("plan-b")
    one = _writer(ns, spark, _plan(1, "plan-a"), "111")
    two = _writer(ns, spark, _plan(2, "plan-b"), "222")
    one.initialize_session()
    two.initialize_session()
    one._finalize_session("2026-11-29 10:05:00")
    two._finalize_session("2026-11-29 10:06:00", failed=True)
    for sql in spark.statements:
        assert "DELETE" not in sql.upper().split(), sql
        if "__inspire_session" in sql:
            assert "WHEN MATCHED" not in sql, "a planned run never merges over the session row"
            # REQ-587 G5b: the session columns are written by the merge in a07_concurrency_merge_test.py, never by overwrite
        if PLAN_TABLE in sql and not sql.lstrip().upper().startswith("SELECT"):
            assert re.search(r"WHERE plan_id = '(plan-a|plan-b)'", sql), sql
    assert spark.plans["plan-a"]["job_run_id"] == 111 and spark.plans["plan-b"]["job_run_id"] == 222, "both rows intact, each with its own run"


def test_check3_artifact_paths_are_distinct_per_plan(ns):
    scoped = ns["inspire_run_scoped_folder"]
    base = "/Workspace/out/Acme"
    a, b = scoped(base, _plan(1, "plan-a")), scoped(base, _plan(2, "plan-b"))
    assert a != b and a.startswith(base) and b.startswith(base)
    assert not a.startswith(b) and not b.startswith(a)
    spark = _FakeSpark()
    w_a, w_b = _writer(ns, spark, _plan(1, "plan-a"), "1"), _writer(ns, spark, _plan(2, "plan-b"), "2")
    assert w_a._spool_path != w_b._spool_path and w_a._ailogs_spool_path != w_b._ailogs_spool_path


def test_check4_each_run_status_is_its_own(ns):
    spark = _FakeSpark()
    spark.seed("plan-a")
    spark.seed("plan-b")
    one = _writer(ns, spark, _plan(1, "plan-a"), "111")
    two = _writer(ns, spark, _plan(2, "plan-b"), "222")
    one.initialize_session()
    two.initialize_session()
    assert spark.plans["plan-a"]["status"] == "running" and spark.plans["plan-b"]["status"] == "running"
    two._finalize_session("2026-11-29 10:06:00", failed=True)
    one._finalize_session("2026-11-29 10:07:00")
    assert spark.plans["plan-a"]["status"] == "done"
    assert spark.plans["plan-b"]["status"] == "failed"


def test_check5_a_single_unplanned_run_is_unchanged(ns):
    obj = _inspire(ns, None)
    assert [u["No"] for u in obj._assign_provisional_ids(_candidates())] == ["AI001UC001", "AI001UC002", "AI001UC003"]
    assert ns["inspire_run_scoped_folder"]("/Workspace/out/Acme", None) == "/Workspace/out/Acme"
    assert obj._tracking_replace_predicate(int(SESSION)) == f"session_id = {SESSION}"
    assert obj._tracking_stage_suffix() == ""
    spark = _FakeSpark()
    writer = _writer(ns, spark, None, "9")
    writer.initialize_session()
    assert any("WHEN MATCHED" in s for s in spark.statements if "__inspire_session" in s), "the unplanned MERGE is as today"
    assert not any(PLAN_TABLE in s for s in spark.statements), "no plan, no plan-store write"
    assert "plan" not in os.path.basename(writer._spool_path)
