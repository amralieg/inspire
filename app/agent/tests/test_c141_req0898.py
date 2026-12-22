import importlib.util
import json
import pathlib

SPEC = importlib.util.spec_from_file_location("conduct_check", pathlib.Path(__file__).resolve().parents[2] / "scripts" / "conduct_check.py")
cc = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(cc)


def test_a_beat_with_a_null_count_is_flagged_and_a_filled_one_passes(tmp_path):
    bad = tmp_path / "bad.jsonl"
    bad.write_text(json.dumps({"counts": {"live": 3, "done": None}}) + "\n")
    good = tmp_path / "good.jsonl"
    good.write_text(json.dumps({"counts": {"live": 3, "done": 0}, "sessions": ["a"], "eta": "04:30Z", "eta_cause": "rate"}) + "\n")
    assert cc.main([str(bad)]) == 1
    assert cc.main([str(good)]) == 0
