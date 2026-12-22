import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import gov_gates as G


def test_silent_sessions():
    assert G.silent_sessions({"c92": 0, "c93": 70}, 80, 60) == ["c92"]
    assert G.silent_sessions({"c93": 70}, 80, 60) == []
