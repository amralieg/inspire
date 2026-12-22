import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_beat.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_beat", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m

def test_next_high_issue_is_first_open_unassigned_high():
    m = _m()
    rows = [{"id": 1, "severity": "Medium", "state": "OPEN"}, {"id": 2, "severity": "High", "state": "DONE"},
            {"id": 3, "severity": "High", "state": "OPEN", "owner": "x"}, {"id": 4, "severity": "High", "state": "OPEN"}]
    assert m.next_high_issue(rows)["id"] == 4
    assert m.next_high_issue([]) is None
