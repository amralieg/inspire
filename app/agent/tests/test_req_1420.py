import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_status.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_status", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


def test_cost_and_live_reply():
    m = _m()
    assert m.cost_status(69, 83) == "GREEN"
    assert m.cost_status(80, 83) == "AMBER"
    assert m.cost_status(90, 83) == "RED"
    assert m.live_reply(12, 14) == "LIVE 12/14"
    assert m.refill_count(12, 14) == 2
    assert m.refill_count(15, 14) == 0
