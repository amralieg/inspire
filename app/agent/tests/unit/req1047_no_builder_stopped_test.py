import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import governor_checks as g  # noqa: E402


def test_beat_flags_a_builder_that_was_live_and_is_no_longer(tmp_path):
    before = [{"path": "a", "live": True}, {"path": "b", "live": True}, {"path": "c", "live": False}]
    assert g.stopped_builders(before, [{"path": "a", "live": True}, {"path": "b", "live": False}]) == ["b"]
    assert g.stopped_builders(before, [{"path": "a", "live": True}, {"path": "b", "live": True}]) == []
