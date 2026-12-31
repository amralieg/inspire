import re
from pathlib import Path

SRC = Path(__file__).resolve().parents[2] / "frontend" / "src"
SMALL = re.compile(r"text-(xs|caption|\[(?:[0-9]|1[0-3])px\])\b")


def code(rel):
    t = (SRC / rel).read_text(encoding="utf8")
    t = re.sub(r"/\*.*?\*/", "", t, flags=re.S)
    return re.sub(r"^\s*//.*$", "", t, flags=re.M)


def test_req653_wizard_text_is_14px_or_more_and_question_16px():
    files = sorted(p.name for p in (SRC / "components" / "valueWizard").glob("*.jsx"))
    assert len(files) >= 8
    for f in files:
        assert not SMALL.search(code(f"components/valueWizard/{f}")), f
    assert re.search(r'data-step-question=""\s+className="text-base ', code("components/valueWizard/StepQuestion.jsx"))


def test_req657_overview_order_and_no_table_no_build_order():
    b = code("components/results/ResultsBusiness.jsx")
    a, s, v = b.find("data-executive-summary"), b.find('label="Techniques"'), b.find("<RunValuePanel")
    assert 0 < a < s < v
    assert not re.search(r"OverviewTable|downloadExcel|<ValueMap", b)
    assert not re.search("build order", b + code("components/ResultsInsights.jsx") + code("components/ValueTotalsPanel.jsx"), re.I)


def test_req657_download_excel_is_on_use_cases_tab():
    assert "Download Excel" in code("pages/ResultsPage.jsx")


def test_req658_no_sort_tiles_inline_priority_advanced_sort_marker():
    p = code("pages/ResultsPage.jsx")
    assert not re.search(r"SORT_ORDERS|label: 'Priority tier'|label: 'Inspire score'", p)
    assert "<Filter size={14} />Advanced" in p
    assert not re.search(r">More filters", p)
    assert 'data-sort-marker=""' in p


def test_req659_discovery_cost_is_a_button_that_opens_the_hours():
    for f in ("components/results/RunHeader.jsx", "components/ValueTotalsPanel.jsx"):
        assert re.search(r'<button[^>]*data-consultant-open=""[^>]*aria-label="Discovery cost: show the hours"[^>]*onClick=', code(f)), f


def test_req660_overview_has_no_stages_checklist_or_stepper():
    allsrc = "\n".join(code(f) for f in ("pages/ResultsPage.jsx", "components/results/RunOutcomeBar.jsx", "components/results/ResultsBusiness.jsx"))
    assert not re.search(r"reviewBarStages|PIPELINE_STAGES|data-run-stepper|stepBarStagesOf", allsrc)
