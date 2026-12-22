import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_beat.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_beat", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m

def test_heartbeat_line_reports_live_closed_and_gap():
    m = _m()
    assert m.heartbeat_line(13, 14, 5) == "HEARTBEAT live 13/14, closed 5, dispatch 1"
    assert m.heartbeat_line(14, 14, 0) == "HEARTBEAT live 14/14, closed 0, dispatch 0"
