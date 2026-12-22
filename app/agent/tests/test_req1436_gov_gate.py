import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import gov_gates as G


def test_stray_runs():
    assert G.stray_runs(["a", "b"], ["a"]) == ["b"]
    assert G.stray_runs(["a"], ["a"]) == []
