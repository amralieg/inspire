import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_an_internal_error_rerun_on_the_scratch_workspace_passes():
    runs = [{"id": "m1", "error": "INTERNAL_ERROR"}, {"id": "m1b", "of": "m1", "workspace": "scratch"}, {"id": "ok"}]
    assert g.rerun_violations(runs, "scratch") == []


def test_an_internal_error_with_no_rerun_or_a_rerun_elsewhere_is_flagged_and_the_two_posts_are_required():
    runs = [{"id": "m1", "error": "INTERNAL_ERROR"}, {"id": "m1b", "of": "m1", "workspace": "other"}]
    assert g.rerun_violations(runs, "scratch") == ["m1: INTERNAL_ERROR with no rerun on scratch"]
    assert g.missing_posts("REQ-0880", [{"kind": "m1_compare", "at": "2026-12-13T17:50Z"}], "2026-12-13T18:00Z", "2026-12-13T18:00Z") == ["cls5k2_verdict not posted by 2026-12-13T18:00Z"]
