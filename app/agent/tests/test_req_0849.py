import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_status.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_status", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


def test_idle_action():
    m = _m()
    assert m.idle_action(52, False, 30) == "close_and_redispatch"
    assert m.idle_action(52, True, 30) == "close"
    assert m.idle_action(10, False, 30) == "keep"
