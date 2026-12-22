import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import governor_checks as g  # noqa: E402


def test_blocked_relay_closes_and_redispatches_without_the_named_blocker():
    r = "walk574g BLOCKED: Arclet asset download failed"
    assert g.blocked_relay(r, "Arclet asset download") == {"close": True, "redispatch_without": "Arclet asset download"}
    assert g.blocked_relay("walk DONE", "x") == {}
