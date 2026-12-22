import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import gov_gates as G


def test_classify_ci():
    assert G.classify_ci([], ["embed"], ["timing"]) == "CLEAN"
    assert G.classify_ci(["embed"], ["embed"], ["timing"]) == "REAL"
    assert G.classify_ci(["timing"], ["embed"], ["timing"]) == "FLAKE"
    assert G.classify_ci(["other"], ["embed"], ["timing"]) == "REAL"
