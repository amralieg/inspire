import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_beat.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_beat", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m

def test_reset_asks_keeps_only_open_items():
    m = _m()
    asks = [{"id": 1, "done": True}, {"id": 2, "done": False}]
    assert m.reset_asks(asks) == [{"id": 2, "done": False}]
