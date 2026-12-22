import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_status.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_status", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


def test_walk_outcomes():
    m = _m()
    r = m.walk_outcomes({"REQ-791": True, "REQ-017": False, "REQ-608": False})
    assert r["done"] == ["REQ-791"]
    assert r["send_back"] == ["REQ-017", "REQ-608"]
    assert m.walk_outcomes({}) == {"done": [], "send_back": []}
