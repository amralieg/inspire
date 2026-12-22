import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import walk_persona_select_check  # noqa: E402


def test_table_without_select_flagged_and_granted_kept():
    d = {"persona": "p", "tables": ["a", "b"], "grants": {"a": ["SELECT"], "b": []}}
    assert walk_persona_select_check.no_select(d) == ["p: lacks SELECT on b"]
