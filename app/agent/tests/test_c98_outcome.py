"""C98-OUTCOME-BUILT / C98-SUM-BOOL: a run_use_case() that returns a status other than 'written'/'stopped', or sums a
True/False column, is caught by the static check of Genie's cells before the run, so Genie repairs it."""
import pytest

OUTCOME = '''
def run_use_case():
    return {"status": "%s", "rows_written": 3, "as_of_date": "2026-01-01", "run_id": "r1"}
'''
STOP = '''
def run_use_case():
    return {"status": "stopped", "stop_reason": "STOP RULE: no rows"}
'''


def _outcome(ns, source):
    return ns["implement_outcome_contract_problems"]([("cell 3", source)], need_entry=True)


def test_status_built_is_flagged_before_the_run(agent_ns):
    found = _outcome(agent_ns, OUTCOME % "built")
    assert len(found) == 1 and "'built'" in found[0] and "neither 'written' nor 'stopped'" in found[0]


@pytest.mark.parametrize("source", [OUTCOME % "written", STOP])
def test_written_and_stopped_stay_valid(agent_ns, source):
    assert _outcome(agent_ns, source) == []


def test_runtime_check_still_reads_built_with_fields_as_written(agent_ns):
    template = agent_ns["GENIE_RUN_CONTROLS_TEMPLATE"]
    start = template.index("def inspire_outcome_problem")
    end = template.index("def inspire_schema_names")
    scope = {"INSPIRE_OUTCOME_SHAPE": agent_ns["IMPLEMENT_OUTCOME_SHAPE"]}
    exec(template[start:end], scope)
    built = {"status": "built", "rows_written": 3, "as_of_date": "d", "run_id": "r"}
    assert scope["inspire_outcome_problem"](scope["inspire_outcome_vocabulary"](built)) == ""
    assert "neither 'written' nor 'stopped'" in scope["inspire_outcome_problem"]({"status": "built"})


@pytest.mark.parametrize("expr", ["F.col('customer_id').isNull()", "F.col('a') > 0", "~F.col('a').isNull()",
                                  "(F.col('a') > 0) & F.col('b').isNotNull()", "F.col('a').isin(1, 2)"])
def test_boolean_sum_is_flagged(agent_ns, expr):
    found = agent_ns["implement_boolean_sum_problems"]([("cell 4", f"df.agg(F.sum({expr}).alias('n'))")])
    assert len(found) == 1 and "F.count_if" in found[0] and "UNEXPECTED_INPUT_TYPE" in found[0]


@pytest.mark.parametrize("source", ["df.agg(F.sum('amount'))", "df.agg(F.sum(F.col('a')))", "df.agg(F.count_if(F.col('a').isNull()))",
                                    "df.agg(F.sum(F.when(F.col('a').isNull(), 1).otherwise(0)))", "total = sum(x > 0 for x in xs)"])
def test_numeric_sums_are_not_flagged(agent_ns, source):
    assert agent_ns["implement_boolean_sum_problems"]([("cell 4", source)]) == []
