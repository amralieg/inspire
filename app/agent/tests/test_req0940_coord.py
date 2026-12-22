import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_beat.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_beat", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m

def test_rerun_starts_now_on_an_idle_workspace_instead_of_queueing():
    m = _m()
    assert m.rerun_action(["ws1", "ws2"]) == ("start", "ws1")
    assert m.rerun_action([]) == ("queue", None)
