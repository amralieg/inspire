import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_status.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_status", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


def test_viewport_gaps():
    m = _m()
    res = {"R04": {"laptop": "pass"}, "R05": {"desktop": "pass", "laptop": "pass"}}
    assert m.viewport_gaps(res) == [("R04", "desktop")]
    assert m.viewport_gaps({"R01": {"desktop": "fail", "laptop": "pass"}}) == [("R01", "desktop")]
