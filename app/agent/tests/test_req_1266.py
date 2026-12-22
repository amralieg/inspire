import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_status.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_status", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


def test_merge_beat():
    m = _m()
    assert m.merge_beat(["fix812d"], True, ["w1"]) == {"merge": ["fix812d"], "dispatch": []}
    assert m.merge_beat([], False, ["w1"]) == {"merge": [], "dispatch": ["w1"]}
    assert m.check("merge_beat", [["fix812d"], True, ["w1"]]) == {"merge": ["fix812d"], "dispatch": []}
