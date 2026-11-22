"""FX-56 (Amr's pick): the Excel and CSV exports carry one fixed set of 34 columns, in this order, for every run: no Quality Bar sheet,
no Foundations sheet, no setting. Strategy levels, data-filter columns, grouping, elite, reason and data columns are all dropped."""
import csv
import io
import json
import types

import openpyxl
import pytest

from v120_artifacts_support import make_inspire
from v130_outputs_test import docs, foundations  # noqa: F401
from v211_strategy_directives_test import FOUR_LEVELS, portfolio

FIXED = ["ID", "Rank", "Business Domain", "Subdomain", "Use Case", "Subtitle", "Inspire Score", "Statement", "Solution",
         "Business Value", "Use Case Kind", "Kind Family", "Sponsor", "Beneficiary", "Analytics Technique", "Type",
         "Value estimate", "KPIs", "Expected Key Results", "Measures of Success", "Financial Benefits", "Non-Financial Benefits",
         "Strategic Alignment", "ROI", "Reusability", "Time to Value", "Data Availability", "Data Accessibility",
         "Architecture Fitness", "Team Skills", "Domain Knowledge", "People Allocation", "Budget Allocation", "Time to Production"]


@pytest.fixture
def rich(docs, monkeypatch):
    monkeypatch.setattr(docs["workspace"], "ImportFormat", types.SimpleNamespace(AUTO="AUTO"), raising=False)
    obj = make_inspire(docs)
    obj.strategy_tree = docs["parse_strategic_context"](json.dumps(FOUR_LEVELS))
    obj.data_foundations = foundations()
    obj.delivery_order = ["N01-U01", "N01-U02"]
    return obj, portfolio()


def test_the_list_is_34_columns():
    assert len(FIXED) == 34 and len(set(FIXED)) == 34


def test_excel_use_cases_sheet_has_exactly_the_fixed_columns_in_order(rich):
    obj, grouped = rich
    obj._generate_use_case_excel("English", "en", grouped)
    book = openpyxl.load_workbook(io.BytesIO(next(iter(obj.w_client.workspace.files.values()))))
    assert [c.value for c in book["Use Cases"][1]] == FIXED


def test_excel_has_no_quality_bar_and_no_foundations_sheet(rich):
    obj, grouped = rich
    obj._generate_use_case_excel("English", "en", grouped)
    book = openpyxl.load_workbook(io.BytesIO(next(iter(obj.w_client.workspace.files.values()))))
    assert book.sheetnames == ["Use Cases"], book.sheetnames


def test_csv_uses_the_same_columns(rich):
    obj, grouped = rich
    obj._normalize_usecase = lambda usecase, name: usecase
    obj._generate_csv_catalog("English", "en", grouped)
    rows = list(csv.reader(io.StringIO(next(iter(obj.w_client.workspace.files.values())).decode("utf-8-sig"))))
    assert rows[0] == FIXED
    assert all(len(row) == len(FIXED) for row in rows)


def test_a_translated_export_keeps_the_same_column_count_and_drops_the_notice_column(rich):
    obj, grouped = rich
    headers, rows, numeric = obj._catalog_export_table(grouped, {}, "Arabic")
    assert len(headers) == len(FIXED) and all(len(r) == len(FIXED) for r in rows)
    assert numeric == {i for i, name in enumerate(FIXED) if name in {
        "Rank", "Inspire Score", "Strategic Alignment", "ROI", "Reusability", "Time to Value", "Data Availability", "Data Accessibility",
        "Architecture Fitness", "Team Skills", "Domain Knowledge", "People Allocation", "Budget Allocation", "Time to Production"}}


def test_the_pdf_word_and_app_column_builder_is_untouched(rich):
    obj, _ = rich
    headers = [h for h, _g, _n in obj._export_columns(True, True, {}, "English")]
    assert "Quality" in headers and "Elite Score" in headers and "Best of Best Reason" in headers
