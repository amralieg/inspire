import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import coord_policy  # noqa: E402


def test_opus_spend_over_eight_dollars_an_hour_is_flagged():
    assert coord_policy.opus_over_cap({"opus": 9.5, "sonnet": 40.0}) == 1.5


def test_spend_at_or_under_the_cap_is_not_flagged_and_other_models_do_not_count():
    assert coord_policy.opus_over_cap({"opus": 8.0}) == 0
    assert coord_policy.opus_over_cap({"sonnet": 99.0}) == 0
