import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import gov_gates as G


def test_go_reply():
    assert G.go_reply(["RECEIVED"]) == "GO"
    assert G.go_reply(["HELLO"]) is None
