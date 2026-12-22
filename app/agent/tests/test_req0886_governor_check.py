import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_a_beat_with_haiku_share_burn_under_the_cap_and_closes_with_shas_passes():
    beat = {"haiku_share": 0.2, "builders": 6, "burn": 14.5, "closed": [{"id": "REQ-1", "sha": "abc"}]}
    assert g.beat_cost_violations(beat) == []


def test_no_haiku_share_burn_over_the_cap_and_a_close_without_a_sha_are_each_flagged():
    beat = {"haiku_share": 0, "builders": 6, "burn": 21.0, "closed": [{"id": "REQ-9"}]}
    assert g.beat_cost_violations(beat) == ["haiku share is not above 0", "burn 21.0 is over $16.0/h with 6 builders", "REQ-9: closed with no SHA on dev"]
    assert g.beat_cost_violations({"haiku_share": 1, "builders": 6})[0].startswith("burn None")
