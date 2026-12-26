import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import gov_gates as G


def test_burn_beat_never_idles():
    assert G.burn_beat(32, 1)["action"] == "scout"
    assert G.burn_beat(16, 1)["action"] == "continue"
    assert G.burn_beat(10, 2)["rate"] == 5.0
    assert G.burn_beat(0, 0)["action"] == "continue"
