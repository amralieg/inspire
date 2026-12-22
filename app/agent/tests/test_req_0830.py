import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_status.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_status", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


def test_beat_line_carries_freeze():
    m = _m()
    b = m.beat_line(True, {"opus": 12.5, "sonnet": 3.0})
    assert b["freeze"] is True
    assert b["family_per_hour"] == {"opus": 12.5, "sonnet": 3.0}
    assert m.beat_line(False, {})["freeze"] is False


def test_frozen_blocks_new_builders():
    m = _m()
    assert m.may_dispatch(True) is False
    assert m.may_dispatch(False) is True
