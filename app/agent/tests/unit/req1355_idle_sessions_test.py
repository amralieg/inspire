import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import governor_checks as g  # noqa: E402


def test_idle_session_without_adopt_or_close_decision_is_flagged():
    ss = [{"name": "a", "idle_s": 2000}, {"name": "b", "idle_s": 2000, "decision": "close"}, {"name": "c", "idle_s": 10}]
    assert g.idle_unadopted(ss) == ["a"]
