import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_beat.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_beat", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m

def test_unresolved_checks_flags_placeholder_ids():
    m = _m()
    assert m.unresolved_checks({"CI": "<id>", "MVP": "run-7", "X": ""}) == ["CI", "X"]
