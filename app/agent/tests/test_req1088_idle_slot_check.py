import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import idle_slot_check  # noqa: E402


def test_builder_waiting_on_gate_flagged_and_closed_acked_builder_kept():
    wait = {"name": "a", "pushed": True, "waiting_on": "ci", "state": "RUNNING"}
    assert idle_slot_check.idle_slots([wait]) == ["a: idle slot, waiting on ci", "a: no DONE <sha> <gate run id> ack"]
    assert idle_slot_check.idle_slots([dict(wait, state="CLOSED", ack="DONE s r")]) == []
