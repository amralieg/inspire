import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import gov_gates as G


def test_release_walks():
    needs = {"w1": ["b1"], "w2": ["b1", "b2"]}
    assert G.release_walks(needs, ["b1"]) == ["w1"]
    assert G.release_walks(needs, ["b1", "b2"]) == ["w1", "w2"]
    assert G.release_walks(needs, []) == []
