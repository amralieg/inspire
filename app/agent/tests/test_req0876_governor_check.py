import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_due_sessions_that_are_closed_pass():
    sessions = [{"id": "featwalkA", "live": False}, {"id": "other", "live": True}]
    assert g.close_violations(sessions, ["featwalkA", "gone"]) == []


def test_a_due_session_still_live_is_flagged_by_name():
    sessions = [{"id": "cls5k2", "live": True}, {"id": "featwalkB", "live": True}]
    assert g.close_violations(sessions, ["cls5k2", "featwalkB"]) == ["cls5k2: due to close and still live", "featwalkB: due to close and still live"]
