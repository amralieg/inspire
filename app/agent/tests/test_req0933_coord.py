import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_beat.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_beat", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m

def test_beat_must_carry_dated_milestones():
    m = _m()
    assert m.beat_has_milestones("Milestone RC2: 2026-12-15T12:30Z\nother")
    assert not m.beat_has_milestones("no dates here, milestone soon")
    assert not m.beat_has_milestones("Milestone RC2: tbd")
