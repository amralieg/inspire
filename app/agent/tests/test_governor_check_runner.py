import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_a_state_file_with_a_violation_prints_it_and_fails(tmp_path):
    p = tmp_path / "s.json"
    p.write_text(json.dumps({"refill_tick_violations": [3, 1, 5], "waiting_relay_violations": [[], []]}))
    lines = []
    assert g.main([str(p)], lines.append) == 1
    assert lines == ["refill_tick_violations: 3 free slots, 5 queued, 1 dispatched, want 3"]


def test_a_clean_state_passes_and_an_unknown_check_is_flagged(tmp_path):
    p = tmp_path / "s.json"
    p.write_text(json.dumps({"refill_tick_violations": [3, 3, 5]}))
    assert g.main([str(p)], lambda s: None) == 0
    assert g.run_checks({"nope": []}) == ["nope: unknown check"]
