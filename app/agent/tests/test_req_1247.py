import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_status.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_status", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


def test_unacked_governance():
    m = _m()
    assert m.unacked_governance(["g1", "g2"], ["g1"]) == ["g2"]
    assert m.unacked_governance(["g1"], ["g1"]) == []
    assert m.check("unacked_governance", [["g7"], []]) == ["g7"]
