import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_status.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_status", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


def test_fill_workers_to_floor_and_close_green_rows():
    m = _m()
    assert m.fill_to_floor({"w10": 0.0, "w11": 1.0, "w3": 0.5}, floor=1.0) == {"w10": 1.0, "w3": 0.5}
    assert m.fill_to_floor({"w10": 1.0}, floor=1.0) == {}
    assert m.closable_rows([{"id": "a", "on_dev": True, "walked": True}, {"id": "b", "on_dev": True, "walked": False}]) == ["a"]
