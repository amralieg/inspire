import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_beat.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_beat", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m

def test_gen_labels_merge_when_its_run_is_clean_others_at_deadline():
    m = _m()
    lanes = [{"name": "gen labels", "run_clean": True, "merged": False}, {"name": "infographic", "run_clean": True, "merged": False},
             {"name": "bubble area", "run_clean": False, "merged": False}]
    assert m.merge_now(lanes, past_deadline=False) == ["gen labels"]
    assert m.merge_now(lanes, past_deadline=True) == ["gen labels", "infographic"]
