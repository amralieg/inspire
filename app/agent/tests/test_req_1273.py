import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_status.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_status", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


def test_relay_waiting():
    m = _m()
    reports = [{"session": "walkdevB", "status": "WAITING"}, {"session": "x", "status": "DONE"}]
    assert m.relay_waiting(reports, "C85") == [("walkdevB", "C85")]
    assert m.relay_waiting([], "C85") == []
    assert m.check("relay_waiting", [reports, "C85"]) == [("walkdevB", "C85")]
