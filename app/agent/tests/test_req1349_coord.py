import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_beat.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_beat", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m

def test_dispatch_needed_keeps_fourteen_live():
    m = _m()
    assert m.dispatch_needed(9) == 5
    assert m.dispatch_needed(14) == 0
    assert m.dispatch_needed(20) == 0
