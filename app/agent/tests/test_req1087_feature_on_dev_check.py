import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import feature_on_dev_check  # noqa: E402


def test_verified_feature_off_dev_or_free_slot_flagged_and_clean_kept():
    d = {"done": [{"id": "R1", "sha": "a"}, {"id": "R2", "sha": "b"}], "dev_shas": ["a"], "live_builders": 13}
    assert feature_on_dev_check.not_on_dev(d) == ["R2: verified b not on dev", "1 of 14 slots not refilled"]
    assert feature_on_dev_check.not_on_dev({"done": [], "dev_shas": [], "live_builders": 14}) == []
