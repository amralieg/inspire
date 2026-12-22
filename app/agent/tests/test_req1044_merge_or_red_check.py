import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import merge_or_red_check  # noqa: E402


def test_unmerged_without_red_flagged_and_merged_or_quoted_kept():
    assert merge_or_red_check.unresolved(["a", "b", "c"], ["a"], {"b": "test x red"}) == ["c: neither merged nor a quoted red"]
    assert merge_or_red_check.unresolved(["a"], ["a"], {}) == []
