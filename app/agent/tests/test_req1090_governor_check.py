import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_received_then_go_then_the_resume_work_passes():
    ev = [{"kind": "received", "at": "23:22Z"}, {"kind": "go", "at": "23:23Z"}, {"kind": "cron", "at": "23:24Z"}, {"kind": "archive", "at": "23:25Z"}]
    assert g.handshake_violations(ev) == []


def test_no_received_no_go_and_work_before_go_are_flagged():
    assert g.handshake_violations([{"kind": "cron", "at": "23:20Z"}]) == ["no RECEIVED reply to the handshake"]
    ev = [{"kind": "received", "at": "23:22Z"}, {"kind": "cron", "at": "23:22Z"}, {"kind": "refill", "at": "23:22Z"}]
    assert g.handshake_violations(ev) == ["no GO received", "cron at 23:22Z: done before GO", "refill at 23:22Z: done before GO"]
