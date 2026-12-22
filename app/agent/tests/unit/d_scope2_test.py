"""D-SCOPE2 (REQ-224, REQ-223): open work is current, not held back, and data_quality_flag 'ok'. Rows the notebook could not check are
not open work and are counted apart; held back rows are named apart. A planted stub of the window conditions that forgets the 'ok'
rule must be caught by the same check the real code passes."""
import p49_work_scope_test as scope
import pytest
from p49_work_scope_test import shell_sql


def _check(open_keys):
    keys = open_keys(scope._db())
    assert "no_pair" not in keys and "unreadable" not in keys, "a row that could not be checked is not open work"
    assert "held_ok" not in keys, "a held back row is not open work"
    assert keys == ["open_ok"]


def test_must_fail_conditions_that_forget_the_ok_rule_are_caught(monkeypatch):
    real = shell_sql.window_conditions
    monkeypatch.setattr(shell_sql, "window_conditions",
                        lambda *a, **k: [c for c in real(*a, **k) if "_inspire_ok" not in c])
    with pytest.raises(AssertionError):
        _check(scope._open_keys)


def test_must_keep_the_real_conditions_leave_only_the_ok_unheld_open_row():
    _check(scope._open_keys)


def test_non_ok_rows_are_counted_apart_and_not_as_open():
    out = shell_sql.status_counts_of([{"v": "New", "c": None, "l": 1, "n": 1, "m": 0, "u": 1},
                                      {"v": "New", "c": None, "l": 0, "n": 2, "m": 0, "u": 0}])
    assert (out["open"], out["unchecked"]) == (1, 2)
