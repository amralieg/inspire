import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import walker_wait_check  # noqa: E402


def test_long_wait_without_decision_flagged_and_decided_or_short_kept():
    ws = [{"name": "a", "state": "WAITING", "minutes": 30, "run": "r1"}, {"name": "b", "state": "WAITING", "minutes": 30, "run": "r2", "decision": "continue"},
          {"name": "c", "state": "WAITING", "minutes": 5, "run": "r3"}]
    assert walker_wait_check.undecided_waits(ws) == ["a: waiting 30 min on r1, no continue or takeover decision"]
