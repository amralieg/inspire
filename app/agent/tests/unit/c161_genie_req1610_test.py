from pathlib import Path


def test_req650_ui_regression_measures_the_fixed_ramp_grid():
    test_path = Path(__file__).parents[3] / "frontend" / "test" / "ui" / "req1610Req650Regression.ui.test.mjs"
    source = test_path.read_text()
    assert "[data-ramp-years]" in source
    assert "gridTemplateColumns" in source
    assert "pageWidth" in source
    assert "yearWidths" in source
