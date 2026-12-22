import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import check_asset_pins  # noqa: E402
import hashlib


def test_missing_and_changed_assets_named_and_good_kept(tmp_path):
    (tmp_path / "ok.json").write_bytes(b"abc")
    (tmp_path / "chg.json").write_bytes(b"xyz")
    pins = {
        "ok": {"repo": "ok.json", "sha256": hashlib.sha256(b"abc").hexdigest(), "size": 3},
        "chg": {"repo": "chg.json", "sha256": hashlib.sha256(b"abc").hexdigest(), "size": 3},
        "gone": {"repo": "gone.json", "sha256": "0", "size": 0},
    }
    assert check_asset_pins.stale_pins(pins, str(tmp_path)) == [
        "chg: chg.json is not the pinned build", "gone: gone.json is missing"]
