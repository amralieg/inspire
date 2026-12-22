import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_the_count_posted_by_the_deadline_passes():
    posts = [{"kind": "new_failure_count", "at": "2026-12-13T16:10Z"}]
    assert g.missing_posts("REQ-0869", posts, "2026-12-13T16:20Z", "2026-12-13T16:15Z") == []


def test_a_missing_or_late_count_is_flagged_only_once_the_deadline_has_passed():
    late = [{"kind": "new_failure_count", "at": "2026-12-13T16:20Z"}]
    assert g.missing_posts("REQ-0869", late, "2026-12-13T16:30Z", "2026-12-13T16:15Z") == ["new_failure_count not posted by 2026-12-13T16:15Z"]
    assert g.missing_posts("REQ-0869", [], "2026-12-13T16:00Z", "2026-12-13T16:15Z") == []
