import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import blocked_relay_check  # noqa: E402


def test_blocked_relay_without_route_flagged_and_routed_kept():
    rs = [{"name": "a", "state": "BLOCKED", "needs": "harness"}, {"name": "b", "state": "BLOCKED", "needs": "x", "builder": "h"}, {"name": "c", "state": "BLOCKED", "needs": "y", "superseded_by": "REQ-473"}]
    assert blocked_relay_check.unrouted_blocks(rs) == ["a: BLOCKED on harness with no superseding REQ or builder"]
