import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import merge_line_presence  # noqa: E402


def test_lane_line_dropped_by_merge_flagged_and_kept_lines_pass():
    lane = ["def keep(): pass", "def dropped(): pass", ""]
    merged = "def keep(): pass\nother = 1\n"
    assert merge_line_presence.missing_lines(lane, merged) == ["def dropped(): pass"]
    assert merge_line_presence.missing_lines(["def keep(): pass"], merged) == []
