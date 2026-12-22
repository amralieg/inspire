import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_status.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_status", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


def test_weakened_checks():
    m = _m()
    old = {"R01": "Open App link", "R02": "x"}
    new = {"R01": "Ready MVP with a live delivered asset", "R02": "x"}
    assert m.weakened_checks(old, new, set()) == ["R01"]
    assert m.weakened_checks(old, new, {"R01"}) == []
    assert m.weakened_checks(old, {"R02": "x"}, set()) == ["R01"]
