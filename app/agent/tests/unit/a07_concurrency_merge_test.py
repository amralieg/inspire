"""A07 G5 part B (REQ-587 T-587-A-05b, REQ-589): planned runs of one session merge their use cases into the shared session row.

Fail-first acceptance tests; the builder never edits them (except to fix a bug in the test itself).

The App reads results_json, processing_status, completed_percent and completed_on from the one __inspire_session row, so a
planned run (self.run_plan set) must publish there without erasing another run:
  1. results_json is appended per AI number: a run replaces only the entries whose id starts with its own AI{run_seq:03d}UC (REQ-811).
  2. a re-run of plan 1 replaces only AI001UC* entries.
  3. the write is a compare-and-set that retries on a lost race or a concurrent-write error (bounded).
  4. processing_status / completed_percent are derived from __inspire_run_plans of the session in the same write.
  5. an unplanned run writes the session row exactly as before.
"""
import json
import os
import re
import sys

import pytest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from _agentload import fresh_agent_namespace

PLAN_TABLE = "__inspire_run_plans"
SESSION_TABLE = "__inspire_session"
SESSION = "5551234"
LITERAL = r"'((?:[^'\\]|\\.)*)'"


def _plan(order, plan_id):
    return {"plan_version": 1, "plan_id": plan_id, "session_id": SESSION, "run_type": "Discover", "order": order,
            "domain": "Sales", "core_tables": ["cat.sch.orders"], "planned_at": "2026-11-29T10:00:00Z"}


def _unescape(text):
    return re.sub(r"\\(.)", r"\1", text)


def _results(order, count=2, domain="Sales"):
    return {"title": f"run {order}", "domains": [{"domain_name": domain, "summary": f"s{order}", "use_cases": [
        {"No": f"AI{order:03d}UC{k:03d}", "Name": f"uc {order}.{k}"} for k in range(1, count + 1)]}]}


@pytest.fixture(scope="module")
def ns():
    return fresh_agent_namespace()


class _Rows:
    def __init__(self, rows=None):
        self.rows = rows or []

    def collect(self):
        return self.rows


class _Logger:
    def __getattr__(self, name):
        return lambda *a, **k: None


class _FakeSpark:
    """One shared store: the session row, the plan rows, and a compare-and-set UPDATE like Delta gives."""

    def __init__(self):
        self.statements = []
        self.plans = {}
        self.row = {"results_json": "{}", "processing_status": "done", "completed_percent": 1.0, "completed_on": None}
        self.before_read = None
        self.raise_once = False
        self.cas_lost = 0

    def seed(self, plan_id, status="planned"):
        self.plans[plan_id] = {"status": status, "job_run_id": None, "session_id": SESSION}

    def set_status(self, plan_id, status):
        self.plans[plan_id]["status"] = status

    def saved(self):
        return json.loads(self.row["results_json"])

    def ids(self):
        return [u["No"] for d in self.saved().get("domains", []) for u in d["use_cases"]]

    def sql(self, sql, *args, **kwargs):
        sql = str(sql)
        self.statements.append(sql)
        if PLAN_TABLE in sql and re.match(r"\s*SELECT", sql):
            return _Rows([{"plan_id": k, "status": v["status"]} for k, v in self.plans.items() if v["session_id"] == SESSION])
        if PLAN_TABLE in sql and re.match(r"\s*UPDATE", sql):
            plan_id = re.search(r"WHERE plan_id = '([^']*)'", sql).group(1)
            row = self.plans[plan_id]
            row["status"] = re.search(r"status = '(\w+)'", sql).group(1)
            job = re.search(r"job_run_id = (\d+)", sql)
            if job:
                row["job_run_id"] = int(job.group(1))
            return _Rows()
        if SESSION_TABLE in sql and re.match(r"\s*SELECT", sql) and "to_json(results_json)" in sql:
            hook, self.before_read = self.before_read, None
            stale = self.row["results_json"]
            if hook:
                hook()  # another run writes after this read: the read is stale when the caller writes back
            return _Rows([{"saved_results": stale}])
        if SESSION_TABLE in sql and re.match(r"\s*UPDATE", sql) and (
                "processing_status" in sql or "results_json = parse_json(" in sql):
            if self.raise_once and "results_json = parse_json(" in sql:
                self.raise_once = False
                raise RuntimeError("[DELTA_CONCURRENT_APPEND] simulated concurrent write")
            cas = re.search(r"COALESCE\(to_json\(results_json\), ''\) = " + LITERAL, sql)
            if cas and _unescape(cas.group(1)) != self.row["results_json"]:
                self.cas_lost += 1
                return _Rows([(0,)])
            new = re.search(r"results_json = parse_json\(" + LITERAL + r"\)", sql)
            if new:
                self.row["results_json"] = _unescape(new.group(1))
            status = re.search(r"processing_status = '(\w+)'", sql)
            if status:
                self.row["processing_status"] = status.group(1)
            percent = re.search(r"completed_percent = ([\d.]+)", sql)
            if percent:
                self.row["completed_percent"] = float(percent.group(1))
            self.row["completed_on"] = None if re.search(r"completed_on = CAST\(NULL", sql) else (
                "set" if "completed_on = TIMESTAMP" in sql else self.row["completed_on"])
            return _Rows([(1,)])
        return _Rows()


def _writer(ns, spark, plan, job_run_id):
    writer = ns["AtomicWriter"](spark=spark, logger=_Logger(), inspire_database="cat.inspire", session_id=int(SESSION),
                                widget_values={}, **({"run_plan": plan} if plan is not None else {}))
    writer._ensure_tables = lambda: None
    writer._session_row_exists = lambda: True
    writer.job_run_id = job_run_id
    writer._run_seq = plan["order"] if plan else 1  # REQ-811: the run-seq claim, fixed
    return writer


def _two(ns, spark):
    spark.seed("plan-a")
    spark.seed("plan-b")
    one, two = _writer(ns, spark, _plan(1, "plan-a"), "111"), _writer(ns, spark, _plan(2, "plan-b"), "222")
    one.initialize_session()
    two.initialize_session()
    return one, two


def test_check1_interleaved_planned_runs_keep_every_use_case(ns):
    spark = _FakeSpark()
    one, two = _two(ns, spark)
    # run 2 publishes between run 1 reading the row and writing it back: run 1 must not erase it
    spark.before_read = lambda: two._finalize_session("2026-11-29 10:06:00", final_results_json=_results(2, 3))
    one._finalize_session("2026-11-29 10:05:00", final_results_json=_results(1, 2))
    ids = spark.ids()
    assert sorted(ids) == ["AI001UC001", "AI001UC002", "AI002UC001", "AI002UC002", "AI002UC003"], ids
    assert len(ids) == len(set(ids)), "no duplicates"
    assert spark.cas_lost >= 1, "the race must really have happened and been retried"


def test_check2_rerun_of_plan_one_replaces_only_its_own_entries(ns):
    spark = _FakeSpark()
    one, two = _two(ns, spark)
    one._finalize_session("2026-11-29 10:05:00", final_results_json=_results(1, 3))
    two._finalize_session("2026-11-29 10:06:00", final_results_json=_results(2, 2))
    again = _writer(ns, spark, _plan(1, "plan-a"), "333")
    again.initialize_session()
    again._finalize_session("2026-11-29 10:10:00", final_results_json=_results(1, 1))
    assert sorted(spark.ids()) == ["AI001UC001", "AI002UC001", "AI002UC002"], spark.ids()


def test_check3_a_concurrent_write_error_on_the_first_attempt_is_retried(ns):
    spark = _FakeSpark()
    one, _two_writer = _two(ns, spark)
    spark.raise_once = True
    one._finalize_session("2026-11-29 10:05:00", final_results_json=_results(1, 2))
    assert sorted(spark.ids()) == ["AI001UC001", "AI001UC002"]
    assert one.session_finalized is True


def test_check3_a_write_that_never_lands_is_bounded_and_reported(ns):
    spark = _FakeSpark()
    one, _two_writer = _two(ns, spark)
    real = spark.sql
    attempts = []

    def always_lose(sql, *a, **k):
        if "results_json = parse_json(" in str(sql):
            attempts.append(1)
            spark.statements.append(str(sql))
            return _Rows([(0,)])
        return real(sql, *a, **k)
    spark.sql = always_lose
    one._finalize_session("2026-11-29 10:05:00", final_results_json=_results(1, 2))
    assert 2 <= len(attempts) <= 6, len(attempts)
    assert one.session_finalized is not True, "a merge that never landed is not a finished session"


@pytest.mark.parametrize("first,second,expect,percent", [
    ("running", "done", "running", 50.0),
    ("done", "done", "done", 100.0),
    ("done", "failed", "done", 100.0),
    ("failed", "failed", "failed", 100.0),
    ("queued", "done", "running", 50.0),
])
def test_check4_session_status_and_percent_come_from_the_plans(ns, first, second, expect, percent):
    spark = _FakeSpark()
    one, two = _two(ns, spark)
    spark.set_status("plan-a", first)
    spark.set_status("plan-b", second)
    # a run that ends re-derives from the plan rows after its own status write; emulate the last writer
    if first in ("done", "failed"):
        spark.set_status("plan-a", "running")
        one._finalize_session("2026-11-29 10:05:00", final_results_json=_results(1), failed=first == "failed")
        spark.set_status("plan-b", second)
    if second in ("done", "failed"):
        spark.set_status("plan-b", "running")
        two._finalize_session("2026-11-29 10:06:00", final_results_json=_results(2), failed=second == "failed")
    if first in ("running", "queued"):
        spark.set_status("plan-a", first)
        two.sync_planned_session("2026-11-29 10:07:00") if hasattr(two, "sync_planned_session") else None
    assert spark.row["processing_status"] == expect, spark.row
    assert spark.row["completed_percent"] == percent, spark.row
    assert (spark.row["completed_on"] is not None) == (expect in ("done", "failed"))


def test_check5_an_unplanned_run_writes_the_session_row_as_today(ns):
    spark = _FakeSpark()
    writer = _writer(ns, spark, None, "9")
    writer.initialize_session()
    assert any("WHEN MATCHED" in s for s in spark.statements if SESSION_TABLE in s), "the unplanned MERGE is as today"
    writer._finalize_session("2026-11-29 10:05:00", final_results_json=_results(1, 2))
    final = [s for s in spark.statements if SESSION_TABLE in s and "completed_on = TIMESTAMP" in s]
    assert final and "processing_status = 'ready'" in final[-1] and "completed_percent = 100.0" in final[-1]
    assert not any(PLAN_TABLE in s for s in spark.statements), "no plan, no plan-store access"
    assert not any("to_json(results_json)" in s for s in spark.statements), "no read-merge for an unplanned run"
