import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import governor_checks as g  # noqa: E402


def test_failed_runs_are_split_into_test_reds_and_infra_and_infra_moves_compares():
    tests = [{"tasks_ran": 100, "state_message": "Workload failed, see run output"}] * 3
    assert g.classify_runs(tests) == {"kinds": ["test"] * 3, "verdict": "test", "move_compares": False}
    mixed = tests[:2] + [{"tasks_ran": 0, "state_message": "Cluster terminated: quota exceeded"}]
    r = g.classify_runs(mixed)
    assert r["kinds"] == ["test", "test", "infra"] and r["move_compares"] is True
