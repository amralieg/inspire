import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import walk_app_grant_check  # noqa: E402


def test_app_principal_without_read_metadata_flagged_and_granted_kept():
    ok = {"app_grants": {"sp": {"c": ["READ METADATA", "SELECT"]}}, "catalogs": ["c"]}
    assert walk_app_grant_check.app_missing(ok) == []
    assert walk_app_grant_check.app_missing({"app_grants": {"sp": {"c": ["SELECT"]}}, "catalogs": ["c"]}) == ["sp: lacks READ METADATA on c"]
