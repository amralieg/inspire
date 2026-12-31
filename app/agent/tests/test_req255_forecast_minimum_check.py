import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import forecast_minimum_check  # noqa: E402


def test_below_minimum_refused_with_inspire_cause_and_enough_data_passes():
    assert forecast_minimum_check.refusal(17, 60) == "Stopped by Inspire because the data has 17 usable periods and a forecast needs 60"
    assert forecast_minimum_check.refusal(60, 60) is None


def test_build_readiness_verdict_for_a_forecast_uses_the_refusal():
    import ast
    lib = pathlib.Path(__file__).resolve().parents[1] / "agent" / "inspire_lib.py"
    funcs = {"deep_signal_verdict", "analysis_minimum_rows", "forecast_minimum_refusal"}
    names = {"INSPIRE_READINESS_RULES", "GENIE_READINESS_THRESHOLDS", "TECHNIQUE_MIN_ROWS", "INSPIRE_FLAG_ONLY_READINESS"}
    body = [n for n in ast.parse(lib.read_text(encoding="utf-8")).body
            if (isinstance(n, ast.FunctionDef) and n.name in funcs)
            or (isinstance(n, (ast.Assign, ast.AnnAssign)) and any(getattr(t, "id", "") in names for t in (n.targets if isinstance(n, ast.Assign) else [n.target])))]
    scope = {}
    exec(compile(ast.Module(body=body, type_ignores=[]), str(lib), "exec"), scope)
    passed, text = scope["deep_signal_verdict"]("E", {"row_count": 17, "join_coverage": 1.0, "periods": 17}, technique="Forecasting")
    assert (passed, text) == (False, forecast_minimum_check.refusal(17, 60))
