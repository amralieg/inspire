import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_fresh_ci_and_mvp_status_files_pass():
    f = {"ci": {"updated_at": "2026-12-15T21:40Z"}, "mvp": {"updated_at": "2026-12-15T21:44Z"}}
    assert g.status_file_fresh_violations(f, "2026-12-15T21:45Z") == []


def test_a_stale_or_missing_status_file_is_flagged():
    f = {"ci": {"updated_at": "2026-12-15T20:00Z"}}
    assert g.status_file_fresh_violations(f, "2026-12-15T21:45Z") == ["ci status file older than 30 min", "mvp status file missing"]
