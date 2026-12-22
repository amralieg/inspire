import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import gov_gates as G


def test_refill_starts():
    assert G.refill_starts(10, 14, 2) == 2
    assert G.refill_starts(10, 14, 9) == 4
    assert G.refill_starts(14, 14, 9) == 0
