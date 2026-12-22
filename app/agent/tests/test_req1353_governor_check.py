import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_a_sent_heartbeat_with_fourteen_live_or_an_empty_queue_passes():
    assert g.heartbeat_refill_live_violations({"heartbeat_sent": True, "live": 14, "queued": 5}) == []
    assert g.heartbeat_refill_live_violations({"heartbeat_sent": True, "live": 9, "queued": 0}) == []


def test_an_unsent_heartbeat_and_a_short_live_count_with_work_queued_are_flagged():
    assert g.heartbeat_refill_live_violations({"live": 9, "queued": 3}) == ["heartbeat not sent", "9 live, want 14, 3 queued"]
