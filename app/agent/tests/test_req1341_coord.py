import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_beat.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_beat", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m

def test_refill_plan_closes_finished_and_dispatches_to_fourteen():
    m = _m()
    b = [{"id": i, "state": "RUNNING"} for i in range(11)] + [{"id": 11, "state": "DONE"}, {"id": 12, "state": "WAITING"}]
    assert m.refill_plan(b) == ([11, 12], 3)
    assert m.refill_plan([], target=2) == ([], 2)
