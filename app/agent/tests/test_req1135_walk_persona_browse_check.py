import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import walk_persona_browse_check  # noqa: E402


def test_catalog_without_browse_flagged_and_granted_kept():
    d = {"persona": "p", "catalogs": ["c1", "c2"], "grants": {"c1": ["BROWSE"], "c2": ["SELECT"]}}
    assert walk_persona_browse_check.no_browse(d) == ["p: lacks BROWSE on c2"]
