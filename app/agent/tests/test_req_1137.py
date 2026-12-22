import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_status.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_status", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


def test_walked_progress_line():
    m = _m()
    assert m.walked_line([{"id": i, "walked": False} for i in range(5)]) == "0 of 5 rows walked"
    assert m.walked_line([{"walked": True}, {"walked": False}]) == "1 of 2 rows walked"
