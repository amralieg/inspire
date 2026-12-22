import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_fourteen_live_with_both_state_files_checked_passes():
    assert g.refill_state_violations(14, 14, ["mvp", "ci"]) == []


def test_fewer_live_than_wanted_and_an_unchecked_state_file_are_flagged():
    assert g.refill_state_violations(11, 14, ["ci"]) == ["11 live, want 14", "mvp state file not checked"]
