import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import live_version  # noqa: E402


def test_live_is_version_serving_live_name_and_newer_is_side():
    assert live_version.live_version([7, 8], "live", {7: "live", 8: "side"}) == {"live": 7, "side": 8}
    assert live_version.live_version([8], "live", {8: "live"}) == {"live": 8, "side": None}
    assert live_version.live_version([8], "live", {}) == {"live": None, "side": 8}
