import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_status.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_status", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


def test_done_builder_is_merged_then_ci_queued():
    m = _m()
    assert m.builder_done_next({"id": "f1dec", "status": "DONE", "sha": "f51f0f430"}) == ["merge dev f51f0f430", "queue ci"]
    assert m.builder_done_next({"id": "f1dec", "status": "RUNNING"}) == []
    assert m.builder_done_next({"id": "f1dec", "status": "DONE"}) == []
