import importlib.util
import json
import pathlib

SPEC = importlib.util.spec_from_file_location("conduct_check", pathlib.Path(__file__).resolve().parents[2] / "scripts" / "conduct_check.py")
cc = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(cc)


def test_a_beat_needs_sessions_and_an_eta_with_its_cause(tmp_path):
    full = {"sessions": ["a"], "eta": "04:30Z", "eta_cause": "measured rate"}
    assert cc.beat_problems(full) == []
    assert "beat lists no sessions" in cc.beat_problems({**full, "sessions": []})
    assert "beat has no ETA" in cc.beat_problems({**full, "eta": ""})
    assert "ETA has no cause" in cc.beat_problems({**full, "eta_cause": ""})
    path = tmp_path / "b.jsonl"
    path.write_text(json.dumps({**full, "eta_cause": ""}) + "\n")
    assert cc.main([str(path)]) == 1
