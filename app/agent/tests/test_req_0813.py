import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_status.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_status", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


def test_budget_blocker_is_replaced_reusing_install():
    m = _m()
    plan = m.replace_on_budget([{"id": "wgen2", "status": "BLOCKER", "reason": "time budget"}, {"id": "ok1", "status": "RUNNING"}])
    assert plan == [{"close": "wgen2", "replace_with": "wgen3", "reuse": ["install", "seed"]}]
    assert m.replace_on_budget([{"id": "x9", "status": "BLOCKER", "reason": "other"}]) == []
