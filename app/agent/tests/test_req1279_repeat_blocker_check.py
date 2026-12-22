import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import repeat_blocker_check  # noqa: E402


def test_second_repro_without_escalation_flagged_and_escalated_kept():
    a = {"signature": "lakebase 403"}
    assert repeat_blocker_check.repeats([a, a]) == ["lakebase 403: second repro not escalated"]
    assert repeat_blocker_check.repeats([a, dict(a, escalated=True)]) == []
