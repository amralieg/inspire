import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_status.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_status", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


def test_dispatch_list_when_no_commits():
    m = _m()
    rows = [("REQ-1", "b1"), ("REQ-2", "b2")]
    out = m.dispatch_list(0, "14:50", "14:45", rows)
    assert out == [{"req": "REQ-1", "owner": "b1", "deadline": "14:45"}, {"req": "REQ-2", "owner": "b2", "deadline": "14:45"}]
    assert m.dispatch_list(0, "14:30", "14:45", rows) == []
    assert m.dispatch_list(3, "14:50", "14:45", rows) == []
