import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_status.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_status", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


def test_quiet_beat():
    m = _m()
    assert m.quiet_beat(False, True) == "no change, load over limit, hold dispatch"
    assert m.quiet_beat(False, False) == "no change"
    assert m.quiet_beat(True, True) == ""
    assert m.check("quiet_beat", [False, True]) == "no change, load over limit, hold dispatch"
