"""REQ-AUD-10: a failed App tile recovers at runtime. A slow tile is run once more, a refusal is left alone, and a broken read gets
one model repair per dataset and failing SQL, kept in memory only."""
import os
import sys
import threading
from types import SimpleNamespace

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SERVER = os.path.join(ROOT, "agent", "app_shell", "server")
if SERVER not in sys.path:
    sys.path.insert(0, SERVER)

import shell_core  # noqa: E402

PAGE = {"id": "p1", "kpis": [{"id": "k1", "dataset": "d1"}], "datasets": [{"name": "d1", "sql": "SELECT amt FROM t"}]}


def _shell(repairs, runs):
    return SimpleNamespace(heal_lock=threading.Lock(), healed={}, repair=lambda *a: repairs.append(a[-1]) or ("SELECT amount FROM t", "renamed"),
                           run=lambda ws, who, sql, params, limit: runs.append(sql) or {"rows": [{"v": 1}]})


def _fix(shell, error, jobs=None):
    done, errors, calls = {}, {("kpi", "k1"): error}, []
    jobs = jobs or {("kpi", "k1"): lambda: calls.append("job") or {"rows": [1]}}
    rebuild = lambda patched: [("kpi", "k1", patched["datasets"][0]["sql"], {})]  # noqa: E731
    fixed = shell_core.Shell.self_fix(shell, None, None, PAGE, jobs, done, errors, rebuild)
    return fixed, done, errors, calls


def test_a_timed_out_tile_is_run_once_more():
    fixed, done, errors, calls = _fix(_shell([], []), "query timed out")
    assert calls == ["job"] and done[("kpi", "k1")] == {"rows": [1]} and errors == {} and fixed == {}


def test_a_refused_tile_is_left_to_its_own_state():
    repairs, runs = [], []
    fixed, done, errors, calls = _fix(_shell(repairs, runs), "PERMISSION_DENIED on t")
    assert (fixed, done, calls, repairs, runs) == ({}, {}, [], [], []) and list(errors) == [("kpi", "k1")]


def test_a_missing_column_gets_one_model_repair_and_the_page_is_not_written():
    repairs, runs, shell = [], [], None
    shell = _shell(repairs, runs)
    fixed, done, errors, _ = _fix(shell, "UNRESOLVED_COLUMN amt")
    assert fixed == {"kpi:k1": "renamed"} and runs == ["SELECT amount FROM t"] and errors == {} and len(repairs) == 1
    assert PAGE["datasets"][0]["sql"] == "SELECT amt FROM t"
    _fix(shell, "UNRESOLVED_COLUMN amt")
    assert len(repairs) == 1, "the same dataset and failing SQL is repaired once"
