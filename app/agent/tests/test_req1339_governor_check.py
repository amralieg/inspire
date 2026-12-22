import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_a_refill_that_fills_every_free_slot_or_empties_the_queue_passes():
    assert g.refill_tick_violations(3, 3, 9) == []
    assert g.refill_tick_violations(3, 1, 1) == []
    assert g.refill_tick_violations(0, 0, 4) == []


def test_a_refill_that_leaves_a_free_slot_with_work_queued_is_flagged():
    assert g.refill_tick_violations(3, 1, 5) == ["3 free slots, 5 queued, 1 dispatched, want 3"]
