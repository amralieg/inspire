import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import governor_checks as g  # noqa: E402


def test_done_and_waiting_relays_are_recorded_done_ones_archived_and_slots_refilled():
    assert g.relay_chores(["walkaud03b DONE", "fiximplookup2 WAITING"]) == ["record", "archive", "record", "refill"]
    assert g.relay_chores([]) == []
