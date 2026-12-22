import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import samples_copy_offer  # noqa: E402


def test_samples_source_gets_copy_offer_on_any_step_and_others_none():
    assert samples_copy_offer.copy_offer("samples.nyc.trips", 9) == {"step": 9, "offer": "Copy samples.nyc.trips into your catalog", "blocks": False}
    assert samples_copy_offer.copy_offer("main.s.t", 9) is None
