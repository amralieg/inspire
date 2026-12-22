import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_status.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_status", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


def test_issue_passes_only_at_every_viewport():
    m = _m()
    r = {"A": {"1440x900": "PASS", "1280x800": "PASS"}, "B": {"1440x900": "PASS"}, "C": {"1440x900": "PASS", "1280x800": "FAIL"}}
    assert m.passing_issues(r) == ["A"]
