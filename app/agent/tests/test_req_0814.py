import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_status.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_status", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


def test_replacement_inherits_passed_rows_so_they_are_not_rerun():
    m = _m()
    b = [{"id": "waws2", "status": "BLOCKER", "reason": "time budget", "passed": ["REQ-608", "AUD-03"], "all": ["REQ-585", "REQ-608", "AUD-03"]}]
    assert m.carry_over(b) == {"waws3": {"skip": ["REQ-608", "AUD-03"], "todo": ["REQ-585"]}}
    assert m.carry_over([{"id": "x1", "status": "RUNNING"}]) == {}
