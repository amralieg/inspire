import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import walk_report_triage  # noqa: E402


def test_red_item_without_fix_flagged_and_routed_or_green_kept():
    items = [{"name": "a", "result": "FAILED"}, {"name": "b", "result": "RED", "fix": "f1"}, {"name": "c", "result": "CHANGES", "duplicate_of": "REQ-1"}, {"name": "d", "result": "PASS"}]
    assert walk_report_triage.unaddressed(items) == ["a: FAILED with no fix dispatched or duplicate-of"]
