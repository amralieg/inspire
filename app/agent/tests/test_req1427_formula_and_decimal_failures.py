"""REQ-1427: the two named failing checks of the scratch-workspace runs. (1) a notebook that writes value_at_stake without a usable
VALUE_AT_STAKE_FORMULA stopped at inspire_merge_run: the pre-run check names it. (2) ArrowInvalid Decimal -> double: the Genie rules tell the
notebook to cast DECIMAL to DOUBLE before toPandas()/createDataFrame()."""
import pytest


def _cell(formula):
    head = f"VALUE_AT_STAKE_FORMULA = {formula!r}\n" if formula is not None else ""
    return [("cell 3", head + "def run_use_case():\n    return {'entity_id': ['a'], 'value_at_stake': [3.0]}\n")]


@pytest.mark.parametrize("formula", [None, "42", "{WEEKS:number}"])
def test_req1427_a_missing_or_unusable_formula_is_named_before_any_run(agent_ns, formula):
    cells = _cell(formula)
    if formula == "{WEEKS:number}":
        cells = [("cell 2", "WEEKS = 4\n")] + cells
    problems = agent_ns["implement_value_formula_problems"](cells)
    assert problems and "VALUE_AT_STAKE_FORMULA" in problems[0]


def test_req1427_must_keep_a_formula_naming_a_column_passes(agent_ns):
    assert agent_ns["implement_value_formula_problems"](_cell("{margin:money} margin lost")) == []


def test_req1427_decimal_is_cast_before_arrow_is_asked_to_hold_it(agent_ns):
    rule = agent_ns["GENIE_DECIMAL_RULE"]
    assert "DOUBLE" in rule and "Decimal" in rule and "createDataFrame" in rule
