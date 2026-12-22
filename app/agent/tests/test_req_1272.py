import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_status.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_status", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


def test_handover_complete():
    m = _m()
    full = ["builders", "watcher", "queue", "merge"]
    assert m.handover_complete(True, [], full) is True
    assert m.handover_complete(False, [], full) is False
    assert m.handover_complete(True, ["c1"], full) is False
    assert m.handover_complete(True, [], ["builders"]) is False
    assert m.check("handover_complete", [True, [], full]) is True
