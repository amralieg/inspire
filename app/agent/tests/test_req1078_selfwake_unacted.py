import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import selfwake_unacted  # noqa: E402


S = [{"name": "a", "state": "DONE", "action": "merged"}, {"name": "b", "state": "BLOCKED"}, {"name": "c", "state": "RUNNING"}]
def test_done_blocked_or_stalled_without_action_flagged():
    assert selfwake_unacted.unacted(S) == ["b: BLOCKED with no action"]
    assert selfwake_unacted.unacted(S[:1] + S[2:]) == []
