import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_status.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_status", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


def test_takeover_gaps():
    m = _m()
    assert m.takeover_gaps(["builders", "watcher", "queue", "merge"]) == []
    assert m.takeover_gaps(["builders", "queue"]) == ["watcher", "merge"]
    assert m.check("takeover_gaps", [["builders"]]) == ["watcher", "queue", "merge"]
