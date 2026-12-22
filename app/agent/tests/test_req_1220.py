import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_status.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_status", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


def test_rollover_beat():
    m = _m()
    assert m.rollover_beat("C81", "C82", True, True) == ["handed to C82 (RECEIVED, GO sent)"]
    assert m.rollover_beat("C81", "C82", False, True)[0].startswith("no heartbeat line")
    assert m.rollover_beat("C81", "C82", True, False) == ["no heartbeat line: GO not sent"]
    assert m.check("rollover_beat", ["C81", "C82", True, True]) == ["handed to C82 (RECEIVED, GO sent)"]
