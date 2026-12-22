import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_a_builder_with_recent_edits_or_a_handed_over_run_passes():
    items = [{"id": "fixrun403", "last_edit": "2026-12-14T23:50Z"}, {"id": "walkdocs2x", "last_edit": "2026-12-14T22:00Z", "handed_over": True}]
    assert g.stallcheck_violations(items, "2026-12-15T00:00Z") == []


def test_a_builder_with_no_edits_and_no_handover_is_flagged_with_its_idle_minutes():
    assert g.stallcheck_violations([{"id": "walkdocs2x", "last_edit": "2026-12-14T22:00Z"}], "2026-12-15T00:00Z") == ["walkdocs2x: no edits for 120 min and its run not handed over"]
