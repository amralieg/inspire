import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_m3_is_feasible_when_the_existing_builders_can_clear_the_rows_in_time():
    assert g.m3_feasible(10, 4, 1.0, "2026-12-13T18:00Z", "2026-12-13T22:00Z") is True


def test_m3_is_not_feasible_with_too_many_rows_or_no_builders_and_the_three_posts_are_required():
    assert g.m3_feasible(40, 4, 1.0, "2026-12-13T18:00Z", "2026-12-13T22:00Z") is False
    assert g.m3_feasible(1, 0, 1.0, "2026-12-13T18:00Z", "2026-12-13T22:00Z") is False
    assert g.missing_posts("REQ-0878", [], "2026-12-13T18:00Z", "2026-12-13T17:30Z") == [
        "opus_spend not posted by 2026-12-13T17:30Z", "m1 not posted by 2026-12-13T17:30Z", "m3_feasibility not posted by 2026-12-13T17:30Z"]
