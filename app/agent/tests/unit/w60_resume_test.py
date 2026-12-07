"""W60 (REQ-806): a stopped or crashed planned run resumes without losing work.

The checkpoint of a planned Discover run is the shared session row (results_json per AI number, processing_status from the plan rows)
and its plan row. These tests stop a run between stages with fakes (the shared fake store of a07_concurrency_merge_test) and resume it:
no use case lost or duplicated, the value and docs states other runs and later steps wrote are kept, status never stuck "running".
"""
import json
import os
import sys

import pytest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from a07_concurrency_merge_test import SESSION, _FakeSpark, _plan, _results, _two, _writer, ns  # noqa: E402,F401


def _publish_with_states(spark, order):
    """Run `order` published; a later step then recorded a value state and a docs state on its first use case."""
    saved = spark.saved()
    for domain in saved["domains"]:
        for uc in domain["use_cases"]:
            if uc["No"] == f"AI{order:03d}UC001":
                uc["value"] = {"state": "valued", "usd": 1200}
                uc["docs"] = {"state": "written"}
    spark.row["results_json"] = json.dumps(saved)


def test_failed_resume_keeps_the_use_cases_of_the_earlier_run(ns):
    spark = _FakeSpark()
    one, _other = _two(ns, spark)
    one._finalize_session("2026-12-01 10:00:00", final_results_json=_results(1, 3))
    again = _writer(ns, spark, _plan(1, "plan-a"), "333")  # the resume: same plan, new job
    again.initialize_session()
    # it stops before any use case exists: the failed finalize carries no domains
    again._finalize_session("2026-12-01 10:10:00", final_results_json={"title": "stopped", "domains": []}, failed=True)
    assert sorted(spark.ids()) == ["AI001UC001", "AI001UC002", "AI001UC003"], spark.ids()


def test_failed_resume_keeps_value_and_docs_states(ns):
    spark = _FakeSpark()
    one, _other = _two(ns, spark)
    one._finalize_session("2026-12-01 10:00:00", final_results_json=_results(1, 2))
    _publish_with_states(spark, 1)
    again = _writer(ns, spark, _plan(1, "plan-a"), "333")
    again.initialize_session()
    again._finalize_session("2026-12-01 10:10:00", final_results_json={"title": "stopped"}, failed=True)
    first = next(u for d in spark.saved()["domains"] for u in d["use_cases"] if u["No"] == "AI001UC001")
    assert first.get("value") == {"state": "valued", "usd": 1200} and first.get("docs") == {"state": "written"}, first


def test_completed_resume_replaces_its_own_entries_once(ns):
    spark = _FakeSpark()
    one, two = _two(ns, spark)
    one._finalize_session("2026-12-01 10:00:00", final_results_json=_results(1, 3))
    two._finalize_session("2026-12-01 10:01:00", final_results_json=_results(2, 2))
    again = _writer(ns, spark, _plan(1, "plan-a"), "333")
    again.initialize_session()
    again._finalize_session("2026-12-01 10:10:00", final_results_json=_results(1, 3))
    ids = spark.ids()
    assert sorted(ids) == ["AI001UC001", "AI001UC002", "AI001UC003", "AI002UC001", "AI002UC002"], ids


@pytest.mark.parametrize("failed", [True, False])
def test_status_is_never_stuck_running_after_a_resume_ends(ns, failed):
    spark = _FakeSpark()
    one, two = _two(ns, spark)
    one._finalize_session("2026-12-01 10:00:00", final_results_json=_results(1, 1))
    two._finalize_session("2026-12-01 10:01:00", final_results_json=_results(2, 1), failed=True)
    again = _writer(ns, spark, _plan(2, "plan-b"), "444")
    again.initialize_session()
    assert spark.row["processing_status"] == "running"  # the resume is in flight
    again._finalize_session("2026-12-01 10:10:00", final_results_json=_results(2, 1), failed=failed)
    assert spark.row["processing_status"] in ("done", "failed"), spark.row
    assert spark.plans["plan-b"]["status"] == ("failed" if failed else "done")
    assert spark.row["completed_on"] is not None
