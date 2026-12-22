import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_beat.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_beat", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m

def test_lane_past_deadline_must_be_merged_or_name_a_blocker():
    m = _m()
    lanes = [{"name": "a", "merged": True}, {"name": "b", "merged": False, "blocker": "K07 rerun"},
             {"name": "c", "merged": False, "blocker": ""}, {"name": "d", "merged": False}]
    assert m.deadline_violations(lanes, past_deadline=True) == ["c", "d"]
    assert m.deadline_violations(lanes, past_deadline=False) == []
