import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_beat.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_beat", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m

def test_mergeable_lanes_are_green_and_unmerged():
    m = _m()
    lanes = [{"name": "a", "ci": "green", "merged": False}, {"name": "b", "ci": "red", "merged": False},
             {"name": "c", "ci": "green", "merged": True}]
    assert [l["name"] for l in m.mergeable_lanes(lanes)] == ["a"]
