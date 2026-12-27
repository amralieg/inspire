"""REQ-081: the plan page shows plan vs actuals for a forecast use case: accuracy counts only past points that have both a forecast and an actual.

Must-keep: the real shell_sql. Must-fail: a temp copy of shell_sql.py whose accuracy query no longer excludes future points.
"""
import importlib.util
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SERVER = os.path.join(ROOT, "agent", "app_shell", "server")
if SERVER not in sys.path:
    sys.path.insert(0, SERVER)

import shell_sql

PAGE = {"id": "p1", "use_case_id": "u1", "result_table": "main.s.t"}
GUARD = "NOT COALESCE(s.`is_future`, false)"


def reads_only_past_scored_points(mod):
    sql = mod.forecast_accuracy_query(PAGE)[0]
    return GUARD in sql and "s.`actual` IS NOT NULL" in sql and "s.`forecast` IS NOT NULL" in sql


def test_must_keep_real_accuracy_query_reads_only_past_points_with_forecast_and_actual():
    assert reads_only_past_scored_points(shell_sql)
    out = shell_sql.forecast_accuracy({"n": 4, "series": 2, "abs_error": 10, "abs_actual": 100, "signed_error": 5, "mase": 0.8}, None)
    assert out["points"] == 4 and out["error"] == 0.1


def test_must_fail_planted_copy_that_counts_future_points_is_caught(tmp_path):
    src = open(os.path.join(SERVER, "shell_sql.py"), encoding="utf-8").read()
    assert GUARD in src
    planted = tmp_path / "shell_sql_planted.py"
    planted.write_text(src.replace(GUARD, "TRUE"), encoding="utf-8")
    spec = importlib.util.spec_from_file_location("shell_sql_planted", planted)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    assert not reads_only_past_scored_points(mod)
