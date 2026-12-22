import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_every_done_blocked_or_stalled_session_with_an_action_passes():
    found = [{"id": "a", "state": "DONE"}, {"id": "b", "state": "WORKING"}, {"id": "c", "state": "stalled"}]
    assert g.sweep_action_violations(found, [{"session": "a"}, {"session": "c"}]) == []


def test_a_done_blocked_or_stalled_session_without_an_action_is_flagged():
    found = [{"id": "a", "state": "DONE"}, {"id": "b", "state": "BLOCKED"}, {"id": "w", "state": "WORKING"}]
    assert g.sweep_action_violations(found, [{"session": "a"}]) == ["b: BLOCKED found by the sweep with no action"]
