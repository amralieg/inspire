import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import lookup_batch_check  # noqa: E402


def test_three_inline_lookups_flagged_and_scout_call_kept():
    inline = [{"tool": "Grep"}, {"tool": "Read"}, {"tool": "Glob"}, {"tool": "Edit"}]
    assert lookup_batch_check.inline_batches(inline) == [3]
    assert lookup_batch_check.inline_batches([{"tool": "Grep"}, {"tool": "Read"}, {"tool": "scout"}]) == []
