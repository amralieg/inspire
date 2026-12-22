import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_an_owned_list_with_no_closable_row_and_full_slots_passes():
    rows = [{"id": "REQ-1", "state": "OPEN", "owner": "a", "green_on_dev": False}, {"id": "REQ-2", "state": "DONE", "owner": "b", "green_on_dev": True}]
    assert g.open_list_violations(rows, {"w10": {"running": 1}, "w11": {"running": 2}}) == []


def test_an_unowned_row_a_green_open_row_and_an_empty_slot_are_each_flagged():
    rows = [{"id": "REQ-1", "state": "OPEN", "owner": "", "green_on_dev": False}, {"id": "REQ-2", "state": "BUILDING", "owner": "b", "green_on_dev": True}]
    assert g.open_list_violations(rows, {"w10": {"running": 0}, "w11": {"running": 1}}) == [
        "REQ-1: no owner in the open list", "REQ-2: green on dev but not closed", "w10: 0 running, below 1"]
