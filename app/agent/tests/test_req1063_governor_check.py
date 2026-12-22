import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_a_beat_by_the_time_and_one_sonnet_builder_on_a_feature_row_passes():
    rows = [{"id": "REQ-634", "kind": "feature"}]
    assert g.beat_add_violations(["2026-12-14T19:44Z"], [{"id": "walk634", "model": "sonnet", "row": "REQ-634"}], rows, "2026-12-14T19:45Z") == []


def test_a_missing_beat_two_additions_and_a_non_feature_or_non_sonnet_addition_are_flagged():
    rows = [{"id": "REQ-634", "kind": "feature"}, {"id": "REQ-9", "kind": "issue"}]
    added = [{"id": "a", "model": "opus", "row": "REQ-634"}, {"id": "b", "model": "sonnet", "row": "REQ-9"}]
    assert g.beat_add_violations(["2026-12-14T19:50Z"], added, rows, "2026-12-14T19:45Z") == [
        "no beat by 2026-12-14T19:45Z", "2 builders added, at most one",
        "a: added builder opus on REQ-634 is not a Sonnet builder on a feature row", "b: added builder sonnet on REQ-9 is not a Sonnet builder on a feature row"]
