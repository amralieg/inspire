import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_status.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_status", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


def test_governor_gaps():
    m = _m()
    assert m.governor_gaps(0, 4, True, 10, 15, "AGREE") == []
    assert m.governor_gaps(0, 6, True, 10, 15, "counter ETA 20m") == ["refill later than 5 min"]
    assert m.governor_gaps(0, None, False, 16, 15, "ok") == ["refill later than 5 min", "beat not posted", "re-plan past its deadline", "no AGREE or counter ETA"]
    assert m.check("governor_gaps", [0, 4, True, 10, 15, "AGREE"]) == []
