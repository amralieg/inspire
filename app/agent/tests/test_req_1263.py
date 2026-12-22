import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_status.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_status", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


def test_refill_dispatch():
    m = _m()
    assert m.refill_dispatch(12, 14, False, ["walk022", "walk023", "walk024"]) == ["walk022", "walk023"]
    assert m.refill_dispatch(14, 14, False, ["walk022"]) == []
    assert m.refill_dispatch(10, 14, True, ["walk022"]) == []
    assert m.check("refill_dispatch", [13, 14, False, ["walk022"]]) == ["walk022"]
