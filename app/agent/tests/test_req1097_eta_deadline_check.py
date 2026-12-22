import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import eta_deadline_check  # noqa: E402


def test_missing_or_late_committed_eta_flagged_and_on_time_kept():
    on = {"at": "2026-12-14T23:45Z", "committed": True, "eta": "21:00"}
    assert eta_deadline_check.eta_problems({"posts": [on], "deadline": "2026-12-15T00:00Z"}) == []
    assert eta_deadline_check.eta_problems({"posts": [], "deadline": "2026-12-15T00:00Z"}) == ["no committed RC ETA sent"]
    assert eta_deadline_check.eta_problems({"posts": [dict(on, at="2026-12-15T00:10Z")], "deadline": "2026-12-15T00:00Z"}) == ["committed ETA sent after 2026-12-15T00:00Z"]
