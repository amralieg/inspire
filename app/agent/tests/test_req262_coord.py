import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_beat.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_beat", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m

def test_suite_reds_count_only_on_the_final_head():
    m = _m()
    runs = [{"suite": "a", "head": "h1", "ok": False}, {"suite": "b", "head": "h2", "ok": False}, {"suite": "c", "head": "h2", "ok": True}]
    assert m.reds_to_reopen(runs, "h2") == ["b"]
