import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import nav_removal_check  # noqa: E402


def test_removed_page_left_in_nav_flagged_and_clean_nav_kept():
    assert nav_removal_check.leftover_nav(["Home", "Performance"], ["Performance"]) == ["Performance: removed page still in nav"]
    assert nav_removal_check.leftover_nav(["Home"], ["Performance"]) == []
