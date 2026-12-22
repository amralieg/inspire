import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_a_full_pool_or_every_high_assigned_passes():
    assert g.free_slot_violations({"a": {"cap": 6, "running": 6}}, [{"id": "REQ-1"}]) == []
    assert g.free_slot_violations({"a": {"cap": 6, "running": 5}}, [{"id": "REQ-1", "assigned": True}]) == []


def test_a_free_slot_with_an_unassigned_high_names_the_next_high_per_free_slot():
    slots = {"a": {"cap": 6, "running": 5}}
    highs = [{"id": "REQ-1", "assigned": True}, {"id": "REQ-2"}, {"id": "REQ-3"}]
    assert g.free_slot_violations(slots, highs) == ["1 slot(s) free and High REQ-2 has no builder"]
