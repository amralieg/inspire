import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_status.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_status", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


def test_next_builders_only_on_allowed_workers_while_one_is_over_cap():
    m = _m()
    loads = {"w6": 2.5, "w10": 0.5, "w11": 1.0, "w3": 0.2}
    assert m.place_builders(loads, ["w10", "w11"], over="w6", cap=2.0) == ["w10", "w11"]
    assert m.place_builders({"w6": 1.5, "w10": 0.5}, ["w10"], over="w6", cap=2.0) == ["w10", "w6"]
