import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_status.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_status", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


def test_blocked_walk_rows_must_name_a_cause_and_split_from_pass():
    m = _m()
    rows = [{"id": "A", "status": "PASS"}, {"id": "B", "status": "BLOCKED", "cause": "no built MVP App"}, {"id": "C", "status": "BLOCKED"}]
    assert m.walk_report(rows) == {"pass": ["A"], "blocked": ["B"], "invalid": ["C"]}
