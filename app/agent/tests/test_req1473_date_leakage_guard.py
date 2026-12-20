"""REQ-1473 root 3: a feature whose date window reads the anchor's own date or a later one is caught before any run (it was only prompt guidance)."""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "unit"))
from v140_implement_test import _cell, _notebook_inspire, _NotebookWorkspace, sdk_stub  # noqa: E402,F401

LEAK = ("from pyspark.sql import functions as F, Window\n"
        "w = Window.partitionBy('k').orderBy(F.datediff(F.col('event_date'), F.lit('1970-01-01').cast('date')))\n"
        "df = df.withColumn('spend_before', F.sum('amount').over(w.rangeBetween(Window.unboundedPreceding, 0)))\n")
CLEAN = LEAK.replace("Window.unboundedPreceding, 0", "Window.unboundedPreceding, -1")
OUTCOME = LEAK.replace("Window.unboundedPreceding, 0", "1, 30")
SQL_LEAK = "q = 'SELECT sum(a) OVER (PARTITION BY k ORDER BY event_date RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS spend_before FROM t'\n"
SQL_CLEAN = SQL_LEAK.replace("CURRENT ROW", "1 PRECEDING")


def _check(agent_ns, source):
    return agent_ns["implement_date_leakage_problems"]([("cell 3", source)])


def test_a_planted_leaking_column_is_caught(agent_ns):
    problems = _check(agent_ns, LEAK)
    assert len(problems) == 1 and "spend_before" in problems[0] and "on or after its anchor" in problems[0]


def test_a_planted_leaking_sql_frame_is_caught(agent_ns):
    problems = _check(agent_ns, SQL_LEAK)
    assert len(problems) == 1 and "spend_before" in problems[0]


def test_clean_features_and_outcome_windows_are_kept(agent_ns):
    for source in (CLEAN, OUTCOME, SQL_CLEAN):
        assert _check(agent_ns, source) == []


def _found(agent_ns, source):
    inst = _notebook_inspire(agent_ns, _NotebookWorkspace({"cells": [_cell(None, source)]}, modified_at=5))
    return [p for p in inst._implement_cell_problems("/W/nb") if p.startswith("date leakage")]


def test_the_build_loop_sends_a_leaking_notebook_back_to_Genie(agent_ns, sdk_stub):
    assert _found(agent_ns, LEAK) and not _found(agent_ns, CLEAN)
