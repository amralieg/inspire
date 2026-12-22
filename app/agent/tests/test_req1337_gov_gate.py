import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import gov_gates as G


def test_sweep_due():
    assert G.sweep_due(None, 5, 10) is True
    assert G.sweep_due(0, 9, 10) is False
    assert G.sweep_due(0, 10, 10) is True
