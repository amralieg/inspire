import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import coord_policy  # noqa: E402


def test_only_the_acknowledged_session_is_closed():
    sessions = [{"id": "cls5k2"}, {"id": "featwalkA"}, {"id": "schemawalk"}]
    assert coord_policy.sessions_to_close(sessions, {"featwalkA"}, now_close={"cls5k2"}) == ["cls5k2", "featwalkA"]


def test_nothing_closes_without_an_ack_or_a_close_now():
    assert coord_policy.sessions_to_close([{"id": "featwalkB"}], set(), now_close=set()) == []
