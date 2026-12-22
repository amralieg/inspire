import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_status.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_status", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


def test_rollover_needed():
    m = _m()
    assert m.rollover_needed(5, 10) == "HAND OFF NOW"
    assert m.rollover_needed(2, 300) == "HAND OFF NOW"
    assert m.rollover_needed(4, 299) == ""
    assert m.check("rollover_needed", [5, 0]) == "HAND OFF NOW"
