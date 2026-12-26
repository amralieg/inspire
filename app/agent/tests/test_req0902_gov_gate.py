import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import gov_gates as G


def test_lane_merge_ok():
    assert G.lane_merge_ok(["a"], {"a": True}) == (True, "ok")
    assert G.lane_merge_ok(["a", "b"], {"a": True, "b": True})[0] is False
    assert G.lane_merge_ok(["a"], {"a": False})[0] is False
    assert G.lane_merge_ok(["a"], {})[0] is False
