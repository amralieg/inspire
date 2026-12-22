import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_an_acked_closed_builder_with_its_slot_refilled_in_time_passes():
    b = {"id": "a", "pushed": True, "waiting_on_gate": True, "ack_sha": "abc", "gate_run": "r1", "closed": True, "closed_at": "2026-12-14T21:40Z", "refilled_at": "2026-12-14T21:43Z"}
    assert g.gate_wait_violations([b, {"id": "w", "pushed": False}], "2026-12-14T21:45Z") == []


def test_a_gate_waiter_without_an_ack_one_still_open_and_a_slot_unfilled_after_five_minutes_are_flagged():
    base = {"pushed": True, "waiting_on_gate": True, "ack_sha": "abc", "gate_run": "r1"}
    items = [dict(base, id="x", ack_sha=None), dict(base, id="y"), dict(base, id="z", closed=True, closed_at="2026-12-14T21:30Z")]
    assert g.gate_wait_violations(items, "2026-12-14T21:45Z") == [
        "x: waiting on a gate without a DONE ack carrying the SHA and gate run id", "y: acked but still holding its slot while the gate runs", "z: slot not refilled within 5 min"]
