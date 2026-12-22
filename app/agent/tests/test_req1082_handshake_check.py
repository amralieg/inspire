import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import handshake_check  # noqa: E402


def test_count_mismatch_or_missing_reply_flagged_and_match_kept():
    assert handshake_check.handoff_mismatch({"sent": {"open": 5}, "received": {"open": 4}, "received_reply": True}) == ["open: sent 5, received 4"]
    assert handshake_check.handoff_mismatch({"sent": {"open": 5}, "received": {"open": 5}, "received_reply": False}) == ["no RECEIVED reply"]
    assert handshake_check.handoff_mismatch({"sent": {"open": 5}, "received": {"open": 5}, "received_reply": True}) == []
