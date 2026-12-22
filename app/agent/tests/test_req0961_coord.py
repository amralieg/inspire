import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_beat.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_beat", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m

def test_issue_rows_must_carry_a_severity():
    m = _m()
    rows = [{"id": "REQ-1", "severity": "High"}, {"id": "REQ-2", "severity": ""}, {"id": "REQ-3"}, {"id": "REQ-4", "severity": "Urgent"}]
    assert m.issues_missing_severity(rows) == ["REQ-2", "REQ-3", "REQ-4"]
