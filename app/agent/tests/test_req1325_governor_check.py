import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_an_acked_go_with_every_handover_step_done_passes():
    h = {"go_at": "2026-12-15T20:35Z", "ack_at": "2026-12-15T20:36Z", "state_file_moved": True, "predecessor_closed": True, "crons_recreated": True}
    assert g.handover_complete_violations(h) == []


def test_no_go_no_ack_and_undone_steps_are_flagged():
    assert g.handover_complete_violations({}) == ["no GO to acknowledge"]
    h = {"go_at": "2026-12-15T20:36Z", "ack_at": "2026-12-15T20:35Z", "state_file_moved": True}
    assert g.handover_complete_violations(h) == ["no GO ACK after the GO", "handover step not done: predecessor_closed", "handover step not done: crons_recreated"]
