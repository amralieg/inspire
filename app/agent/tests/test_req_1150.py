import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_status.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_status", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


def test_unwalked_rows_listed_for_the_watcher():
    m = _m()
    assert m.unwalked(["REQ-024", "REQ-065", "REQ-048"], {"REQ-065"}) == ["REQ-024", "REQ-048"]
    assert m.unwalked(["A"], {"A"}) == []
