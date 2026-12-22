import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import gov_gates as G


def test_walk_gate():
    assert G.walk_gate([]) == {"run": True, "waiting_on": [], "cleanup_after": False}
    assert G.walk_gate(["b2", "b1"]) == {"run": False, "waiting_on": ["b1", "b2"], "cleanup_after": True}
