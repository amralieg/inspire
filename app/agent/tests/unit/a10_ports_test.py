"""REQ-466, REQ-555 (agent part), REQ-329: the ports of FX-56 and REQ-319.

A: the agent's export (the CSV; the Excel workbook moved to the App in FX-116, so A3 and A4 live in the App's xlsxDoc tests) is the
fixed 34-column set of FX-56, in order, with none of the columns Amr dropped in REQ-466.
B: the history source a generated notebook inlines defines every one-value Grouping helper it calls, so a one-value Grouping is
refused in plain words, never a NameError, and a many-value Grouping keeps its column (REQ-329)."""
import csv
import io

import pytest

from v120_artifacts_support import make_inspire
from v130_outputs_test import docs, value_uc  # noqa: F401
from v207_app_reads_after_build_test import _inlined

FIXED = ["ID", "Rank", "Business Domain", "Subdomain", "Use Case", "Subtitle", "Inspire Score", "Statement", "Solution", "Business Value",
         "Use Case Kind", "Kind Family", "Sponsor", "Beneficiary", "Analytics Technique", "Type", "Value estimate", "KPIs",
         "Expected Key Results", "Measures of Success", "Financial Benefits", "Non-Financial Benefits", "Strategic Alignment", "ROI",
         "Reusability", "Time to Value", "Data Availability", "Data Accessibility", "Architecture Fitness", "Team Skills",
         "Domain Knowledge", "People Allocation", "Budget Allocation", "Time to Production"]
DROPPED = ["Quality", "Meets your quality bar", "Elite Score", "Quality Score", "Best-of-Best Score", "Priority", "Value", "Feasibility",
           "What we serve", "How it works", "Where the value comes from", "Business Priority Alignment", "Strategic Goals Alignment",
           "Tables Involved", "Data Foundations", "Primary Table", "Suggested Grouping", "Record Level", "Result Database",
           "Priority Reasons", "Quality Reasons", "Below Bar Reason", "Coverage Pick Reason", "Has Databricks AI", "Best of Best",
           "Best of Best Reason", "Key Measure", "Elite Status", "Verdict", "Decision", "Decision Owner", "Decision Cadence", "KPI",
           "Value Driver", "Evidence Columns", "Join Path", "Build Path", "Red-Team Note", "Notebook"]


def _csv(ns):
    obj = make_inspire(ns)
    grouped = {"Sales": [value_uc("N01-U01", "Sales", **{"Suggested Grouping": "region", "Elite Score": 0.8, "Verdict": "Build"})]}
    obj.delivery_order = ["N01-U01"]
    obj._generate_csv_catalog("English", "en", grouped)
    path = next(p for p in obj.w_client.workspace.files if str(p).endswith(".csv"))
    return list(csv.reader(io.StringIO(obj.w_client.workspace.files[path].decode("utf-8").lstrip("﻿"))))


def test_a1_the_export_columns_are_the_34_fixed_ones_in_order(docs):
    assert _csv(docs)[0] == FIXED


def test_a2_no_column_amr_dropped_is_in_the_export(docs):
    assert [h for h in _csv(docs)[0] if h in DROPPED] == []


def test_a5_every_csv_row_has_one_cell_per_header(docs):
    sheet = _csv(docs)
    assert len(sheet) == 2 and all(len(row) == len(sheet[0]) for row in sheet)
    assert dict(zip(sheet[0], sheet[1]))["ID"] == "N01-U01"


def _generated(agent_ns):
    notebook = {"__name__": "generated"}
    exec(compile(_inlined(agent_ns), "<generated>", "exec"), notebook)
    return notebook


def test_b1_a_one_value_grouping_in_the_inlined_source_is_refused_in_plain_words_without_a_name_error(agent_ns):
    pd = pytest.importorskip("pandas")
    notebook = _generated(agent_ns)
    frame = pd.DataFrame({"region": ["a"] * 40, "v": range(40)})
    with pytest.raises(BaseException) as caught:
        notebook["inspire_group_records"](frame, group_by="region", out=lambda *_: None)
    assert not isinstance(caught.value, NameError) and "has one value in this data" in str(caught.value)


def test_b2_a_many_value_grouping_keeps_its_column(agent_ns):
    pd = pytest.importorskip("pandas")
    notebook = _generated(agent_ns)
    frame = pd.DataFrame({"region": ["a", "b", "b", "a"] * 10, "v": range(40)})
    notebook["inspire_group_records"](frame, group_by="region", out=lambda *_: None)
    assert notebook["INSPIRE_RUN_GROUPING"]["group_by"] == ["region"]


def test_b3_every_inspire_helper_the_inlined_source_calls_is_defined_in_it(agent_ns):
    """REQ-319 (unt30): the NameError of a rebuild with Grouping came from a caller inlined without its definition. Every `inspire_*`
    name the inlined source calls is a function it defines itself, and the one-value check is among them."""
    import ast
    tree = ast.parse(_inlined(agent_ns))
    defined = {n.name for n in ast.walk(tree) if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef))}
    called = {n.func.id for n in ast.walk(tree) if isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id.startswith("inspire_")}
    assert "inspire_group_one_value_held" in called
    assert sorted(called - defined) == []
