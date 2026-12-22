import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_a_dev_commit_by_the_deadline_or_a_dispatch_list_with_deadlines_passes():
    assert g.stalled_dev_violations(["2026-12-13T14:30Z"], "2026-12-13T14:45Z", "2026-12-13T15:00Z", []) == []
    assert g.stalled_dev_violations([], "2026-12-13T14:45Z", "2026-12-13T14:50Z", [{"id": "a", "deadline": "2026-12-13T16:00Z"}]) == []
    assert g.stalled_dev_violations([], "2026-12-13T14:45Z", "2026-12-13T14:40Z", []) == []


def test_no_dev_commit_and_no_dispatch_list_or_a_dispatch_with_no_deadline_is_flagged():
    assert g.stalled_dev_violations([], "2026-12-13T14:45Z", "2026-12-13T14:50Z", []) == ["dev has no new commit by 2026-12-13T14:45Z and no dispatch list was sent"]
    assert g.stalled_dev_violations([], "2026-12-13T14:45Z", "2026-12-13T14:50Z", [{"id": "a"}]) == ["dispatch a: no deadline"]
