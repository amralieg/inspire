"""REQ-AUD-10 (c138g33): the runtime self-heal leaves a permission refusal alone, and a repair that failed is not asked again on every load."""
from aud10_self_fix_test import KEY, _fixed


def test_req_aud_10_a_permission_refusal_gets_no_model_repair(tmp_path):
    shell, page, calls, rebuild, errors = _fixed(tmp_path, "[INSUFFICIENT_PERMISSIONS] User does not have SELECT on main.x.y")
    done = {}
    assert shell.self_fix(None, "u", page, {}, done, errors, rebuild) == {} and KEY in errors and not done and calls["repair"] == 0


def test_req_aud_10_a_repair_that_found_nothing_is_not_asked_again(tmp_path):
    shell, page, calls, rebuild, errors = _fixed(tmp_path, "[UNRESOLVED_COLUMN.WITH_SUGGESTION] column nope cannot be resolved", repaired=())
    assert shell.self_fix(None, "u", page, {}, {}, errors, rebuild) == {} and KEY in errors
    shell.self_fix(None, "u", page, {}, {}, errors, rebuild)
    assert calls["repair"] == 1 and calls["run"] == 0, "one repair ask for the dataset and SQL, and no run of an empty repair"
