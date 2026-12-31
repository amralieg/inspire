import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import gov_gates as G


def test_rebase_missing():
    assert G.rebase_missing([]) == ["ci", "review", "merge", "walk"]
    assert G.rebase_missing(["ci", "merge"]) == ["review", "walk"]
    assert G.rebase_missing(["ci", "review", "merge", "walk"]) == []
