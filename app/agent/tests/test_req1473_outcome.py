"""REQ-1473: generated use-case runs stopped without writing their outcome (InspireOutcomeMissing) for three reasons, each a bad notebook
that its own run-time guard rightly refused, but only at the end of the run, after every step had run:
(1) not_applicable=['max_mase'] with no recorded denominator, (2) a write of value_at_stake with no VALUE_AT_STAKE_FORMULA, (3) a rows
frame for the earlier rows, which also reads the other rows of the same date, so the leakage check stopped the run.
The guards stay as they are; the gate that reads the cells after each Genie round now sends each notebook back before the first run."""
import os
import sys

import pytest

UNIT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "unit")
if UNIT not in sys.path:
    sys.path.insert(0, UNIT)

from v140_implement_test import _NotebookWorkspace, _cell, _notebook_inspire, sdk_stub  # noqa: F401  (sdk_stub is a fixture)
from rc2_zero_alert_acceptance_test import _write

WRITE = "result = inspire_write_result(frame, result_table, accepted=accepted, passed=3, missed=None, not_applicable=['max_mase'])\n"
RECORD = "inspire_record_denominator('naive_error', naive_mae)\n"


# class 1: not_applicable= with no recorded denominator
def test_a_not_applicable_criterion_with_no_recorded_denominator_is_sent_back_before_the_run(agent_ns):
    problems = agent_ns["implement_not_applicable_problems"]([("cell 4", "def run_use_case():\n    " + WRITE)])
    assert len(problems) == 1
    assert "cell 4 line 2 lists max_mase in not_applicable=" in problems[0]
    assert "inspire_record_denominator('naive_error', count)" in problems[0] and "its denominator is not recorded this run" in problems[0]


@pytest.mark.parametrize("cells", [
    [("cell 3", RECORD), ("cell 4", "def run_use_case():\n    " + WRITE)],
    [("cell 4", "def run_use_case():\n    " + RECORD + "    " + WRITE)],
    [("cell 4", "stability = inspire_topk_stability(a, b, k)\nr = inspire_write_result(f, t, not_applicable=['min_topk_stability'])\n")],
    [("cell 4", "r = inspire_write_result(f, t, not_applicable=None)\n")],
    [("cell 4", "r = inspire_write_result(f, t, not_applicable=skipped)\n")],
    [("cell 4", "r = inspire_write_result(f, t, not_applicable=['fdr_alpha'])\n")],
    [("cell 4", "def broken(:\n")],
    [],
])
def test_a_not_applicable_criterion_whose_denominator_the_run_records_is_never_flagged(agent_ns, cells):
    assert agent_ns["implement_not_applicable_problems"](cells) == []


def test_the_write_still_refuses_an_unrecorded_not_applicable_claim_and_a_claim_over_a_nonzero_denominator(fresh_ns):
    # must-keep: the run-time guard is unchanged
    fresh_ns["INSPIRE_SETTINGS_APPLIED"] = {"max_mase": "1"}
    with pytest.raises(ValueError, match="its denominator is not recorded this run"):
        _write(fresh_ns, {"max_mase": "1"}, accepted=True, not_applicable=["max_mase"])
    fresh_ns["inspire_record_denominator"]("naive_error", 0.4)
    with pytest.raises(ValueError, match="the denominator recorded for it is 0.4"):
        _write(fresh_ns, {"max_mase": "1"}, accepted=True, not_applicable=["max_mase"])
    fresh_ns["inspire_record_denominator"]("naive_error", 0)
    assert _write(fresh_ns, {"max_mase": "1"}, accepted=True, not_applicable=["max_mase"])["accepted"] is True


# class 2: no top-level VALUE_AT_STAKE_FORMULA
STAKE_WRITE = ("def run_use_case():\n    frame['value_at_stake'] = frame['amount'] * 0.1\n"
               "    return inspire_write_result(frame, result_table, accepted=True, passed=3)\n")
FORMULA = "VALUE_AT_STAKE_FORMULA = '{amount:money} at stake'\n"


def test_a_notebook_that_writes_value_at_stake_with_no_formula_is_sent_back_before_the_run(agent_ns):
    problems = agent_ns["implement_value_formula_problems"]([("cell 3", "x = 1\n"), ("cell 4", STAKE_WRITE)])
    assert len(problems) == 1
    assert problems[0].startswith("no cell defines VALUE_AT_STAKE_FORMULA at its top level")
    assert "the notebook has no VALUE_AT_STAKE_FORMULA" in problems[0] and "define VALUE_AT_STAKE_FORMULA at top level" in problems[0]


def test_a_formula_defined_inside_a_function_is_not_top_level_and_is_sent_back(agent_ns):
    cell = "def setup():\n    VALUE_AT_STAKE_FORMULA = '{amount:money} at stake'\n"
    assert len(agent_ns["implement_value_formula_problems"]([("cell 2", cell), ("cell 4", STAKE_WRITE)])) == 1


@pytest.mark.parametrize("cells", [
    [("cell 2", FORMULA), ("cell 4", STAKE_WRITE)],
    [("cell 4", FORMULA + STAKE_WRITE)],
    [("cell 2", "VALUE_AT_STAKE_FORMULA: str = '{amount:money} at stake'\n"), ("cell 4", STAKE_WRITE)],
    [("cell 4", "def run_use_case():\n    return inspire_write_result(frame, result_table, accepted=True, passed=3)\n")],
    [("cell 4", "x = 'value_at_stake'\n")],
    [("cell 4", "def broken(:\n"), ("cell 5", STAKE_WRITE)],
    [],
])
def test_a_notebook_with_its_formula_or_no_value_at_stake_write_is_never_flagged(agent_ns, cells):
    assert agent_ns["implement_value_formula_problems"](cells) == []


# class 3: a rows frame for the earlier rows
ROWS = ("def build_features(orders):\n"
        "    w = Window.partitionBy('customer_id').orderBy('order_date').rowsBetween(Window.unboundedPreceding, -1)\n"
        "    return orders.withColumn('latest_feature_date', F.max('order_date').over(w))\n")
SQL_ROWS = ("def build_features():\n    return spark.sql('SELECT max(order_date) OVER (PARTITION BY c ORDER BY order_date "
            "ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING) AS latest FROM t')\n")
RANGE = ("def build_features(orders):\n"
         "    w = Window.partitionBy('customer_id').orderBy(F.datediff('order_date', F.lit('1970-01-01'))).rangeBetween(Window.unboundedPreceding, -1)\n"
         "    return orders.withColumn('latest_feature_date', F.max('order_date').over(w))\n")


def test_a_rows_frame_over_the_earlier_rows_is_sent_back_with_the_range_frame_to_use(agent_ns):
    check = agent_ns["implement_prior_window_problems"]
    for cell in (ROWS, SQL_ROWS):
        problems = check([("cell 6", cell)])
        assert len(problems) == 1 and problems[0].startswith("cell 6 line 2 reads the earlier rows with a rows frame"), problems
        assert "rangeBetween(Window.unboundedPreceding, -1)" in problems[0] and "the leakage check stops the run" in problems[0]


@pytest.mark.parametrize("cells", [
    [("cell 6", RANGE)],
    [("cell 6", ROWS.replace("    w =", "    orders = orders.dropDuplicates(['customer_id', 'order_date'])\n    w =", 1))],
    [("cell 6", "def f(o):\n    w = Window.partitionBy('c').orderBy('d').rowsBetween(-6, 0)\n    return o.withColumn('x', F.avg('a').over(w))\n")],
    [("cell 6", "def broken(:\n"), ("cell 7", ROWS)],
    [],
])
def test_a_range_frame_a_one_row_per_date_frame_or_a_frame_that_ends_on_the_current_row_is_never_flagged(agent_ns, cells):
    assert agent_ns["implement_prior_window_problems"](cells) == []


# the gate that runs after each Genie round carries all three
def _problems(agent_ns, cells):
    notebook = {"cells": [_cell("Databricks AI instruction", "# instruction")] + [_cell(None, source) for source in cells]
                + [_cell(agent_ns["GENIE_NUMBER_HELPERS_TITLE"], agent_ns["GENIE_NUMBER_TEXT_SOURCE"]),
                   _cell("Run controls (go/inspire, do not edit)", "def main():\n    inspire_write_summary('f', 't', 'r', 'd')\n")]}
    return _notebook_inspire(agent_ns, _NotebookWorkspace(notebook, modified_at=5))._implement_cell_problems("/W/nb")


def test_the_cell_check_after_each_genie_round_sends_back_all_three_classes(agent_ns, sdk_stub):
    problems = _problems(agent_ns, ["def run_use_case():\n    " + WRITE, STAKE_WRITE, ROWS])
    assert any("lists max_mase in not_applicable=" in p for p in problems)
    assert any(p.startswith("no cell defines VALUE_AT_STAKE_FORMULA") for p in problems)
    assert any("reads the earlier rows with a rows frame" in p for p in problems)


def test_the_cell_check_leaves_a_good_notebook_alone(agent_ns, sdk_stub):
    problems = _problems(agent_ns, [FORMULA, RECORD, "def run_use_case():\n    " + WRITE, STAKE_WRITE, RANGE])
    assert not any(word in p for p in problems for word in ("not_applicable=", "VALUE_AT_STAKE_FORMULA", "rows frame")), problems
