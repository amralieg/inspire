import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
from coord_conduct_check import violations  # noqa: E402

DONE = {"required": True, "successor": "c152", "children_archived": True, "relays_forwarded": True}


def test_a_finished_builder_still_open_in_the_live_sessions_blocks_the_hand_off_even_when_the_handoff_list_is_omitted():
    state = {"handoff": dict(DONE), "builders": [{"name": "h210", "state": "done"}, {"name": "rev4", "state": "blocked"},
                                                   {"name": "h300", "state": "running"}, {"name": "rev5", "state": "done", "closed": True}]}
    found = [v for v in violations(state) if "REQ-1600" in v]
    assert len(found) == 2 and "h210" in found[0] and "rev4" in found[1]


def test_a_builder_in_both_the_list_and_the_live_sessions_is_named_once():
    state = {"handoff": {**DONE, "finished_left_open": ["h210"]}, "builders": [{"name": "h210", "state": "done"}]}
    assert len([v for v in violations(state) if "REQ-1600" in v]) == 1


def test_running_or_closed_builders_pass_and_a_hand_off_not_required_ignores_them():
    assert not [v for v in violations({"handoff": dict(DONE), "builders": [{"name": "h1", "state": "running"}, {"name": "h2", "state": "done", "closed": True}]}) if "REQ-1600" in v]
    assert not [v for v in violations({"handoff": {"required": False}, "builders": [{"name": "h1", "state": "done"}]}) if "REQ-1600" in v]
