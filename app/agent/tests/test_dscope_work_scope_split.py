import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import work_scope_split  # noqa: E402


def test_work_excludes_held_back_and_unflagged_rows_named_separately():
    rows = [{"id": "a", "flagged": True}, {"id": "b", "flagged": True, "held_back": True}, {"id": "c"}]
    assert work_scope_split.split_scope(rows) == {"work": ["a"], "held_back": ["b"], "never_open": ["c"]}
