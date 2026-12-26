from pathlib import Path


ROOT = Path(__file__).resolve().parents[3]


def test_req_488_not_calculated_run_value_uses_red_box():
    source = (ROOT / "frontend/src/components/ValueTotalsPanel.jsx").read_text()
    fallback = source.split("export function RunValueLine", 1)[1].split("RunValueKinds", 1)[0]
    assert 'data-run-value-box=""' in fallback.split(") : (", 1)[1]
    results = (ROOT / "frontend/src/pages/ResultsPage.jsx").read_text()
    assert "{allTotals && <div" not in results
