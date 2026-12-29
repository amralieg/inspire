import pathlib
import re
import subprocess
import sys

SCRIPTS = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(SCRIPTS))
import coordinator_conduct_check as cc  # noqa: E402

REPO = SCRIPTS.parent.parent
FIX616 = "4b60456f1552be7db7af8d9eae23263e0829079c"


def test_req1007_fix616_commit_is_not_an_ancestor_of_this_checkout():
    assert cc.forbidden_ancestor_violations({"forbidden": [FIX616]}, str(REPO)) == []
    assert cc.forbidden_ancestor_violations({"forbidden": [subprocess.run(["git", "-C", str(REPO), "rev-parse", "HEAD"], capture_output=True, text=True).stdout.strip()]}, str(REPO))


def test_req1007_fix616_walk_diff_is_present_and_names_no_catalog_literal():
    walk = (REPO / "app/scripts/live_walk/walk616.mjs").read_text()
    assert (REPO / "app/scripts/live_walk/walklib.mjs").is_file()
    assert not re.search(r"['\"`][a-z][a-z0-9_]*\.[a-z][a-z0-9_]*\.[a-z][a-z0-9_]*['\"`]|\b(?:\w+_cat|samples|hive_metastore|adb-\d+)\b", walk, re.I)


def test_req1007_the_literal_has_its_own_issue_row_in_the_ledger():
    rows = (REPO / "app/docs/requirements/ledger.md").read_text().splitlines()
    row = next(r for r in rows if r.startswith("| REQ-1042 |"))
    assert "catalog literal appears under reports/" in row
