import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_a_sweep_covering_every_live_builder_passes():
    assert g.sweep_coverage_violations(["a", "b"], ["b", "a", "old"]) == []


def test_a_live_builder_missing_from_the_sweep_is_flagged():
    assert g.sweep_coverage_violations(["a", "b", "c"], ["a"]) == ["b: live builder missing from the sweep", "c: live builder missing from the sweep"]
