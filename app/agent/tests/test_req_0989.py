import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_status.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_status", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


def test_selfwake_acts_on_done_blocked_stalled_and_never_pauses():
    m = _m()
    sweep = [{"id": "a", "status": "DONE"}, {"id": "b", "status": "BLOCKED"}, {"id": "c", "status": "RUNNING", "idle_s": 900}, {"id": "d", "status": "RUNNING", "idle_s": 10}]
    assert m.selfwake_actions(sweep, stall_s=600) == [("a", "close"), ("b", "unblock"), ("c", "nudge")]
    assert "pause" not in {a for _, a in m.selfwake_actions(sweep)}
