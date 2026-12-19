"""REQ-1427: a generated notebook's output-contract refusal reaches the repair with the contract's own examples, and a repeat stops.

Root cause: the run turns the ValueError of inspire_merge_run into the failure text the repair reads with inspire_redact_text, which
hides every quoted string that is not a known name as 'a data value'. The refusals of VALUE_AT_STAKE_FORMULA and
VALUE_AT_STAKE_EXPRESSION end with go/inspire's own example ("such as '{margin_lost_week:money} margin lost ...'"), so the repair read
"such as 'a data value'", never saw the {name:format} or greatest( ) shape, and rebuilt the same miss (13 of 21 readiness and repair
runs failed). The examples are go/inspire's text, not data: they stay. A frame line number in the failure text also moved on every
rebuild, so the same refusal was not seen as a repeat and every rebuild launched a new job.
"""
import pytest

SCHEMA = [("entity_id", "string"), ("value_at_stake", "double"), ("value", "double"), ("rank", "int")]
PLAIN = {"basis": "measured", "kind": "money", "currency": "USD", "amounts": {}, "constants": {}, "formula": "the lapsed amount, plain words"}
NEEDS_EXPRESSION = {"basis": "measured", "kind": "money", "currency": "USD", "amounts": {}, "expression_required": True,
                    "constants": {"BASELINE_INDEX_PCT": 100.0}, "expression": None}
SHOWN = {"assumptions": [{"name": "BASELINE_INDEX_PCT", "value": 100.0, "kind": "number"}]}


def _as_the_run_tells_it(ns, problems):
    """What inspire_failure_text hands the repair: the refusal, redacted against the names the run knows."""
    message = "go/inspire did not write the business output: " + "; ".join(problems)
    return ns["inspire_redact_text"](message, set(), " ; ".join(name for name, _kind in SCHEMA))


def test_a_formula_without_a_named_column_reaches_the_repair_with_its_example(agent_ns):
    _formula, problems = agent_ns["inspire_value_formula"](PLAIN, SCHEMA)
    told = _as_the_run_tells_it(agent_ns, problems)
    assert agent_ns["INSPIRE_VALUE_FORMULA_EXAMPLE"] in told
    assert "such as 'a data value'" not in told


def test_a_missing_expression_reaches_the_repair_with_its_example(agent_ns):
    _expression, problems = agent_ns["inspire_value_expression"](NEEDS_EXPRESSION, SCHEMA, SHOWN)
    assert problems
    told = _as_the_run_tells_it(agent_ns, problems)
    assert agent_ns["INSPIRE_VALUE_EXPRESSION_EXAMPLE"] in told
    assert "such as 'a data value'" not in told


def test_a_real_data_value_in_a_refusal_is_still_hidden(agent_ns):
    told = agent_ns["inspire_redact_text"]("could not convert 'Acme Corp Ltd' to a number; such as "
                                           f"'{agent_ns['INSPIRE_VALUE_EXPRESSION_EXAMPLE']}'", set(), "")
    assert "Acme Corp Ltd" not in told
    assert agent_ns["INSPIRE_VALUE_EXPRESSION_EXAMPLE"] in told


def _error(line, rows):
    return ("stopped without writing: run_use_case() raised ValueError: go/inspire did not write the business output: "
            f"{rows} rows have a value_at_stake that VALUE_AT_STAKE_EXPRESSION does not give from the row's own numbers "
            f"(at write_outputs line {line}: rows_written = inspire_write_result(; inspire_write_result line 6714: return inspire_merge_run(; "
            "inspire_merge_run line 6301: raise ValueError(\"go/inspire did not write the business output: \" + \"; \".join(problems)))")


@pytest.mark.parametrize("first, second", [(_error(325, 27), _error(327, 27)), (_error(325, 27), _error(325, 9))])
def test_the_same_refusal_after_a_rebuild_is_a_repeat_whatever_line_or_count_it_names(agent_ns, first, second):
    history = [{"error": first, "kind": "rebuild_with_error"}]
    assert agent_ns["implement_repeated_rebuild"](history, second)


def test_a_different_refusal_is_not_a_repeat(agent_ns):
    other = ("stopped without writing: run_use_case() raised ValueError: go/inspire did not write the business output: "
             "AI_CATEGORIES must be a top-level dict of 1 to 3 categories (at inspire_write_result line 6705: ai = x)")
    assert not agent_ns["implement_repeated_rebuild"]([{"error": _error(325, 27), "kind": "rebuild_with_error"}], other)
