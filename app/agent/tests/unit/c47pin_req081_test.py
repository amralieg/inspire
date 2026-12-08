"""REQ-081 (c47 pin): the plan page compares forecast with actuals and shows an accuracy table. On the base the accuracy comes from the
past (non-future) series points that have both a forecast and an actual: error, bias, and the lift of people's overrides."""
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SERVER = os.path.join(ROOT, "agent", "app_shell", "server")
if SERVER not in sys.path:
    sys.path.insert(0, SERVER)

import shell_sql

PAGE = {"id": "p1", "use_case_id": "u1", "result_table": "main.s.t"}


def test_req081_accuracy_reads_only_past_points_that_have_a_forecast_and_an_actual():
    sql, _params = shell_sql.forecast_accuracy_query(PAGE)
    assert "NOT COALESCE(s.`is_future`, false)" in sql
    assert "s.`actual` IS NOT NULL" in sql and "s.`forecast` IS NOT NULL" in sql
    assert "ABS(s.`forecast` - s.`actual`)" in sql


def test_req081_accuracy_reports_error_bias_and_the_lift_of_overrides_over_the_model():
    out = shell_sql.forecast_accuracy({"n": 4, "series": 2, "abs_error": 10, "abs_actual": 100, "signed_error": 5, "mase": 0.8},
                                      {"n": 2, "model_error": 20, "people_error": 5, "helped": 2, "hurt": 0})
    assert (out["points"], out["series"], out["error"], out["bias"], out["mase"]) == (4, 2, 0.1, 0.05, 0.8)
    assert (out["overrides"], out["helped"], out["hurt"], out["lift"]) == (2, 2, 0, 0.75)


def test_req081_no_actuals_yet_gives_no_error_instead_of_a_made_up_one():
    out = shell_sql.forecast_accuracy(None, None)
    assert out["points"] == 0 and out["error"] is None and out["bias"] is None and out["lift"] is None


def test_req081_the_app_serves_plan_results_and_forecast_accuracy():
    core = open(os.path.join(SERVER, "shell_core.py")).read()
    assert "    def plan_results(self, headers" in core and "    def forecast_accuracy(self, headers" in core
