import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


ROWS = [{"id": "a", "kind": "feature", "state": "DONE", "done_at": "2026-12-14T19:40Z"}, {"id": "b", "kind": "issue", "state": "DONE", "done_at": "2026-12-14T19:00Z"}]


def test_a_feature_done_before_the_deadline_passes():
    assert g.feature_done_by(ROWS, "2026-12-14T20:00Z", "2026-12-14T20:05Z") == []


def test_no_feature_done_at_the_deadline_is_flagged_and_an_issue_does_not_count():
    assert g.feature_done_by(ROWS[1:], "2026-12-14T20:00Z", "2026-12-14T20:00Z") == ["no feature DONE by 2026-12-14T20:00Z"]


def test_a_feature_done_late_does_not_count_and_before_the_deadline_nothing_is_flagged():
    late = [{"kind": "feature", "state": "DONE", "done_at": "2026-12-14T20:30Z"}]
    assert g.feature_done_by(late, "2026-12-14T20:00Z", "2026-12-14T21:00Z")
    assert g.feature_done_by([], "2026-12-14T20:00Z", "2026-12-14T19:00Z") == []


def test_violations_carries_the_deadline_check_so_the_conduct_gate_runs_it():
    state = {"feature": {"rows": [], "deadline": "2026-12-14T20:00Z", "now": "2026-12-14T20:00Z"}}
    assert g.violations(state) == ["REQ-1062 no feature DONE by 2026-12-14T20:00Z"]
