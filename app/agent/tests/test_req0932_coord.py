import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_beat.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_beat", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m

def test_staffing_gap_starts_builders_up_to_six():
    m = _m()
    assert m.staffing_gap(["a", "b"]) == 4
    assert m.staffing_gap(list("abcdefg")) == 0
    assert m.staffing_gap([], target=3) == 3
