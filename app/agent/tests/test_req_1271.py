import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_status.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_status", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


def test_handoff_actions():
    m = _m()
    assert m.handoff_actions(True, ["c1", "c2"]) == ["send GO", "delete cron c1", "delete cron c2"]
    assert m.handoff_actions(False, ["c1"]) == []
    assert m.check("handoff_actions", [True, []]) == ["send GO"]
