import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_status.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_status", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


def test_walk_close_blockers():
    m = _m()
    assert m.walk_close_blockers({"R05": "pass", "R07": "pending", "R08": "running", "R09": "fail"}) == ["R07", "R08", "R09"]
    assert m.walk_close_blockers({"R05": "PASS"}) == []
    assert m.walk_close_blockers({}) == ["no rows"]
