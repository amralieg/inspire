import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_an_ended_run_read_by_the_coordinator_with_no_restart_passes_and_a_live_run_is_free():
    runs = [{"id": "ttfuc", "state": "ended", "result_read": True}, {"id": "cards", "state": "live"}]
    assert g.walk_result_violations(runs) == []


def test_an_unread_result_and_a_builder_restart_are_each_flagged():
    runs = [{"id": "a", "state": "ended"}, {"id": "b", "state": "live", "restarts": 1}]
    assert g.walk_result_violations(runs) == ["a: ended and its result was not read", "b: builder restarted 1 times"]
