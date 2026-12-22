import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_a_full_refill_with_a_dev_green_builder_and_a_true_reply_passes():
    r = {"live": "14/14", "dev_merge_eta": "2026-12-16T02:00Z", "rc_eta": "unknown: dev not green"}
    assert g.dev_green_refill_violations(14, 14, [{"goal": "dev_green", "state": "RUNNING"}], "2026-12-16T00:00Z", "2026-12-16T00:00Z", r) == []


def test_a_short_refill_no_dev_green_builder_and_a_wrong_or_thin_reply_are_flagged():
    out = g.dev_green_refill_violations(11, 14, [{"goal": "walk", "state": "RUNNING"}], "2026-12-16T00:01Z", "2026-12-16T00:00Z", {"live": "14/14"})
    assert out == ["11/14 live at the 2026-12-16T00:00Z deadline", "no builder on getting dev green",
                   "reply missing dev_merge_eta", "reply missing rc_eta", "reply says 14/14, actual 11/14"]
