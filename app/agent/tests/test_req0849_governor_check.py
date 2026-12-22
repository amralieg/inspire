import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_a_busy_session_and_an_idle_one_read_closed_and_redispatched_pass():
    sessions = [{"id": "a", "last_active": "2026-12-13T14:30Z"},
                {"id": "devwalk1", "last_active": "2026-12-13T13:41Z", "result_read": True, "closed": True, "redispatched": True}]
    assert g.idle_session_violations(sessions, "2026-12-13T14:33Z") == []


def test_an_idle_session_left_open_or_unread_or_without_a_next_use_is_flagged_with_its_idle_time():
    sessions = [{"id": "devwalk1", "last_active": "2026-12-13T13:41Z"}, {"id": "b", "last_active": "2026-12-13T13:41Z", "result_read": True, "closed": True}]
    out = g.idle_session_violations(sessions, "2026-12-13T14:33Z")
    assert [o.split(":")[0] for o in out] == ["devwalk1", "b"] and "idle 52 min" in out[0]
