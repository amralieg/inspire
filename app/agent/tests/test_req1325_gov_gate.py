import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import gov_gates as G


def test_handover_complete():
    assert G.handover_complete(["GO ACK"], []) is True
    assert G.handover_complete(["GO ACK"], ["x"]) is False
    assert G.handover_complete([], []) is False
