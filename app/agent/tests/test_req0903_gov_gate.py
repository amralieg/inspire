import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import gov_gates as G


def test_walk_queue_needs_install():
    w = ["w1", "w2", "w3", "w4", "w5"]
    assert G.walk_queue(None, 10, w) == {"state": "WAIT_INSTALL", "run": []}
    assert G.walk_queue(5, 10, w) == {"state": "READY", "run": w}
    assert G.walk_queue(15, 10, w)["state"] == "LATE"
