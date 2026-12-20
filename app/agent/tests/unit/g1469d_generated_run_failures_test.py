"""REQ-1469 (g1469d): three failures of generated use-case notebooks.
(a) inspire_record_denominator(key, None) raised TypeError; an unmeasured count is unknown and a non-number a clear ValueError.
(b) a VALUE_AT_STAKE_FORMULA that names only constants names no column of the rows; caught before any run.
(c) a cell that raises on the group_by the person chose stops every run with that Grouping; caught before any run."""
import pytest

STAKE = "def run_use_case():\n    frame = {'value_at_stake': [1.0]}\n    return {'status': 'written'}\n"


def test_a_missing_count_is_unknown_and_a_bad_count_is_a_clear_value_error(fresh_ns):
    record = fresh_ns["inspire_record_denominator"]
    record("naive_error", 3.0)
    assert record("naive_error", None) is None
    assert "naive_error" not in fresh_ns["INSPIRE_DENOMINATORS"], "unknown is recorded as no number, never an invented one"
    assert fresh_ns["inspire_recorded_denominator"]("max_mase") is None
    for bad in ("many", True, float("nan"), -1):
        with pytest.raises(ValueError, match="takes a finite count of 0 or more"):
            record("naive_error", bad)


def test_a_formula_naming_only_constants_is_refused_before_any_run(agent_ns):
    check = lambda src: agent_ns["implement_value_formula_problems"]([("cell 3", src)])
    only_constants = "WEEKS = 4\nVALUE_AT_STAKE_FORMULA = '{WEEKS:number} weeks'\n" + STAKE
    [problem] = check(only_constants)
    assert "names no column of the rows" in problem
    assert check("WEEKS = 4\nVALUE_AT_STAKE_FORMULA = '{margin:money} x {WEEKS:number} weeks'\n" + STAKE) == []


GROUP_REJECT = '''
def _validate_parameters():
    if group_by != "all":
        raise ValueError(f"group_by is {group_by!r}; this use case requires all")
'''
GROUP_REJECT_ROWS = '''
def _validate_parameters():
    checks = [(group_by == "all", "group_by", group_by, "all")]
    for passed, name, value, allowed in checks:
        if not passed:
            raise ValueError(name)
'''
GROUP_FINE = '''
def _validate_parameters():
    if min_rows < 1:
        raise ValueError("min_rows")

def load(group_by):
    if group_by == "all":
        return 1
    return 2
'''


@pytest.mark.parametrize("source", [GROUP_REJECT, GROUP_REJECT_ROWS], ids=["if_raise", "checks_tuple"])
def test_a_cell_that_rejects_the_chosen_grouping_is_refused(agent_ns, source):
    [problem] = agent_ns["implement_group_by_rejection_problems"]([("cell 4", source)])
    assert problem.startswith("group_by check:") and "explicit Grouping wins" in problem


def test_a_cell_that_only_reads_the_grouping_is_kept(agent_ns):
    assert agent_ns["implement_group_by_rejection_problems"]([("cell 4", GROUP_FINE)]) == []


# REQ-1469 (c112h1469): a notebook that reads none of the settings the App declares for it stops its preview or readiness run with
# "Settings: no step of this notebook reads ..."; the build refuses it before any run and sends it back to Genie.
def _controls(names, settings_read=True):
    run = {"settings": [{"name": name, "kind": "number"} for name in names], "settings_read": settings_read}
    return "INSPIRE_RUN = " + repr(run) + "\n"


READS_BY_NAME = "min_auc = float(dbutils.widgets.get('min_auc'))\n\ndef run_use_case():\n    return {'status': 'stopped' if min_auc > 0.9 else 'written'}\n"
READS_NOTHING = "def run_use_case():\n    return {'status': 'written'}\n"
LISTS_ONLY = "def run_use_case():\n    return {'na': ['min_auc']}\n"
READS_ACCEPTED = "def run_use_case():\n    return inspire_accepted('min_auc', 0.8)\n"


def test_a_notebook_that_reads_no_declared_setting_is_refused_before_any_run(agent_ns):
    check = lambda source, names=("min_auc",), read=True: agent_ns["implement_unread_setting_problems"](
        [("cell 3", source)], _controls(names, read))
    for source in (READS_NOTHING, LISTS_ONLY):
        [problem] = check(source)
        assert agent_ns["IMPLEMENT_SETTINGS_UNREAD_MARK"] in problem and "min_auc" in problem, problem
    assert check(READS_BY_NAME) == [] and check(READS_ACCEPTED) == []
    assert check(READS_NOTHING, read=False) == [], "a notebook the guard does not apply to is never refused"
    assert check(READS_NOTHING, names=("run_scope", "act_now_capacity")) == [], "the Run controls read these themselves"
    assert check(READS_NOTHING, names=()) == []
    assert agent_ns["implement_unread_setting_problems"]([("cell 3", READS_NOTHING)], "not python (") == []
