"""REQ-AUD-10: a failed App tile recovers by itself: a slow tile is run once more, a missing table is left alone, a broken read gets one model repair."""
import shell_core
from settings_write_path_test import _shell

KEY = ("kpi", "total_loss")


def _fixed(tmp_path, error, repaired=("SELECT 1 AS fixed", "said")):
    shell, _sp, _ws = _shell(str(tmp_path))
    calls = {"repair": 0, "run": 0}

    def repair(*args):
        calls["repair"] += 1
        return repaired

    def run(*args):
        calls["run"] += 1
        return {"rows": [{"fixed": 1}]}

    shell.repair, shell.run = repair, run
    page = shell.pages[0]
    rebuild = lambda patched: [("kpi", "total_loss", "SELECT 1", {})]
    return shell, page, calls, rebuild, {KEY: error}


def test_req_aud_10_a_timed_out_tile_is_run_once_more_with_no_model_repair(tmp_path):
    shell, page, calls, rebuild, errors = _fixed(tmp_path, "statement timed out")
    done = {}
    shell.self_fix(None, "u", page, {KEY: lambda: {"rows": ["again"]}}, done, errors, rebuild)
    assert done[KEY] == {"rows": ["again"]} and KEY not in errors and calls["repair"] == 0


def test_req_aud_10_a_missing_table_is_left_to_its_own_state(tmp_path):
    shell, page, calls, rebuild, errors = _fixed(tmp_path, "[TABLE_OR_VIEW_NOT_FOUND] main.x.y")
    done = {}
    assert shell.self_fix(None, "u", page, {}, done, errors, rebuild) == {} and KEY in errors and not done and calls["repair"] == 0


def test_req_aud_10_a_broken_read_gets_one_repair_per_dataset_and_sql(tmp_path):
    shell, page, calls, rebuild, errors = _fixed(tmp_path, "[UNRESOLVED_COLUMN.WITH_SUGGESTION] column nope cannot be resolved")
    done = {}
    fixed = shell.self_fix(None, "u", page, {}, done, errors, rebuild)
    assert fixed == {"kpi:total_loss": "said"} and KEY not in errors and done[KEY] == {"rows": [{"fixed": 1}]}
    again = {KEY: "[UNRESOLVED_COLUMN.WITH_SUGGESTION] column nope cannot be resolved"}
    shell.self_fix(None, "u", page, {}, {}, again, rebuild)
    assert calls["repair"] == 1, "the same dataset and SQL is repaired once, not on every load"


def test_req_aud_10_the_model_is_given_the_error_and_the_failing_sql(tmp_path):
    # Amr: "ask an AI what to do and pass it the error": the real repair() hands the raw error and the old SQL to the agent.
    shell, page, _calls, rebuild, errors = _fixed(tmp_path, "[UNRESOLVED_COLUMN.WITH_SUGGESTION] column nope cannot be resolved")
    seen = {}
    shell.run = lambda *a, **k: {"columns": [], "rows": [{"fixed": 1}]}
    shell.read_tables = lambda sql: ()
    shell.agent.repair_sql = lambda ws, who, pid, error, old, columns: (seen.update(error=error, old=old) or ("SELECT 1 AS fixed", "said"))
    del shell.__dict__["repair"]  # use the real repair, not the stub
    fixed = shell.self_fix(None, "u", page, {}, {}, errors, rebuild)
    assert "column nope cannot be resolved" in seen["error"] and seen["old"] and fixed
