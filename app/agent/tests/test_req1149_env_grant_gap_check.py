import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import env_grant_gap_check  # noqa: E402


def test_privilege_errors_become_named_grant_gaps_and_other_errors_none():
    assert env_grant_gap_check.grant_gaps(["user lacks SELECT on main.s.t", "Workload failed"]) == ["SELECT on main.s.t"]
    assert env_grant_gap_check.grant_gaps(["timeout"]) == []
