import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import forecast_minimum_check  # noqa: E402


def test_below_minimum_refused_with_inspire_cause_and_enough_data_passes():
    assert forecast_minimum_check.refusal(17, 60) == "Stopped by Inspire because the data has 17 usable periods and a forecast needs 60"
    assert forecast_minimum_check.refusal(60, 60) is None
