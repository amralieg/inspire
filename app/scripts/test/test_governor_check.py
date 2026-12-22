import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from governor_check import violations

GOOD = {
    "now": "2026-12-22T21:00:00Z",
    "features": [{"id": "F1", "state": "DONE", "dev_sha": "abc", "done_at": "2026-12-22T18:00:00Z"}],
    "feature_deadlines": [{"row": "REQ-1035", "due": "2026-12-22T18:30:00Z", "need": 1}],
    "beat": {"last_at": "2026-12-22T20:50:00Z", "max_age_s": 1800, "names_builders": True},
    "builders": [{"id": f"b{i}", "state": "live", "model": "sonnet", "row": f"REQ-{i}", "last_output_at": "2026-12-22T20:55:00Z"} for i in range(12)],
    "walkers": [{"id": "w1", "stalled": True, "terminated": True, "relaunched": True}],
    "ci_runs": [{"id": "r1", "status": "INTERNAL_ERROR", "resubmitted": True}],
    "final_deadline": "2026-12-31T23:59:00Z",
    "scheduled": [{"row": "REQ-1043", "due": "2026-12-22T20:00:00Z", "done": True}],
}


def bad(**change):
    state = {**GOOD, **change}
    return violations(state)


def test_clean_state_has_no_violations():
    assert violations(GOOD) == []


def test_missed_feature_deadline_is_flagged():
    assert any("REQ-1062" in v for v in bad(feature_deadlines=[{"row": "REQ-1062", "due": "2026-12-22T20:00:00Z", "need": 2}]))


def test_stale_beat_and_unnamed_builders_are_flagged():
    assert any("beat stale" in v for v in bad(beat={"last_at": "2026-12-22T10:00:00Z", "names_builders": True}))
    assert any("name the builders" in v for v in bad(beat={"last_at": "2026-12-22T20:59:00Z", "names_builders": False}))


def test_builder_count_model_assignment_silence_and_idle_are_flagged():
    builders = GOOD["builders"][:11] + [{"id": "x", "state": "live", "model": "opus", "last_output_at": "2026-12-22T19:00:00Z"}, {"id": "y", "state": "idle"}]
    found = bad(builders=builders)
    assert any("not sonnet" in v for v in found) and any("no feature row" in v for v in found)
    assert any("silent" in v for v in found) and any("idle builder y" in v for v in found)
    assert any("under target" in v for v in bad(builders=GOOD["builders"][:5]))


def test_stalled_walker_unresubmitted_ci_overdue_action_and_open_features_after_deadline_are_flagged():
    found = bad(now="2027-01-01T00:00:00Z",
                features=[{"id": "F2", "state": "OPEN"}],
                feature_deadlines=[],
                walkers=[{"id": "w", "stalled": True}],
                ci_runs=[{"id": "r", "status": "INTERNAL_ERROR"}],
                scheduled=[{"row": "REQ-1044", "due": "2026-12-22T20:00:00Z", "action": "merge"}])
    assert any("walker w" in v for v in found) and any("CI run r" in v for v in found)
    assert any("1 features not DONE" in v for v in found) and any("REQ-1044" in v for v in found)


def test_two_releases_each_with_e2e_and_browser_open_are_required():
    ready = [{"name": "A", "e2e_passed": True, "opened_in_browser": True}, {"name": "B", "e2e_passed": True, "opened_in_browser": True}]
    assert bad(releases_wanted=2, releases=ready) == []
    assert any("1 releases ready, 2 wanted" in v for v in bad(releases_wanted=2, releases=ready[:1]))
    found = bad(releases_wanted=2, releases=[ready[0], {"name": "B", "e2e_passed": False, "opened_in_browser": False}])
    assert any("release B has no passing E2E" in v for v in found) and any("release B not opened in a browser" in v for v in found)
