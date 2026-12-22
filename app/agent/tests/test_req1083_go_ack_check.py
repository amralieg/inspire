import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import go_ack_check  # noqa: E402


def test_missing_ack_owner_or_idle_flagged_and_complete_kept():
    assert go_ack_check.go_unacked({"go_at": "20:55", "ack_at": "20:56", "owns": "Inspire", "previous_idle": True}) == []
    assert go_ack_check.go_unacked({"go_at": "20:55"}) == ["no GO ACK after GO", "GO ACK does not state what the coordinator owns", "previous coordinator not confirmed idle"]
