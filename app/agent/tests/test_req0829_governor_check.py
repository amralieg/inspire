import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_a_waiting_builder_with_a_run_and_a_follow_up_passes():
    assert g.waiting_builder_violations([{"id": "wgen3", "state": "waiting", "waits_on": "r9", "follow_up": "walk the App"}, {"id": "x", "state": "running"}]) == []


def test_a_waiting_builder_with_no_run_or_no_follow_up_is_flagged():
    out = g.waiting_builder_violations([{"id": "wgen3", "state": "waiting", "follow_up": "walk"}, {"id": "s3", "state": "waiting", "waits_on": "r1"}])
    assert out == ["wgen3: waiting on no run id", "s3: waiting with no follow-up when the run ends"]
