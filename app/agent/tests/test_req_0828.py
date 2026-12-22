import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_status.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_status", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


def test_redispatch_plan():
    m = _m()
    plan = m.redispatch_plan({"REQ-793": 2, "REQ-608": 1, "REQ-017": 0})
    assert plan == [("REQ-793", "opus"), ("REQ-608", "sonnet")]
    assert m.redispatch_plan({}) == []
