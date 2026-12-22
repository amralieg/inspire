import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_burn_at_or_under_the_cap_needs_no_pause_and_an_over_cap_beat_naming_a_builder_passes():
    assert g.burn_pause_violations({"burn": 16.0}) == []
    assert g.burn_pause_violations({"burn": 19.0, "paused": "b3", "builder_ids": ["b1", "b3"]}) == []


def test_over_the_cap_with_no_pause_a_pause_of_a_stranger_or_no_burn_at_all_is_flagged():
    assert g.burn_pause_violations({"burn": 19.0, "builder_ids": ["b1"]}) == ["burn 19.0 over $16.0/h and no builder named as paused"]
    assert g.burn_pause_violations({"burn": 19.0, "paused": "zz", "builder_ids": ["b1"]})
    assert g.burn_pause_violations({}) == ["beat shows no burn"]
