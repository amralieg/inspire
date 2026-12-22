import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_status.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_status", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


def test_continuation_runs_only_when_the_run_succeeded():
    m = _m()
    w = {"run": "r1", "cmd": "node walk634_gen.mjs --dash {d} --alert {a} --warehouse {w}", "args": {"d": "D", "a": "A", "w": "W"}, "rows": "R01-R05"}
    assert m.continuation(w, "SUCCESS") == "node walk634_gen.mjs --dash D --alert A --warehouse W R01-R05"
    assert m.continuation(w, "RUNNING") is None and m.continuation(w, "FAILED") is None
