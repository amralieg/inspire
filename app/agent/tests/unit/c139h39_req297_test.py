"""REQ-297: a run that checked records and wrote no result says it found nothing to act on. Planted must-fail: a stub that ignores the
run summary (the original defect) gives 'No rows match' and is caught; the real code keeps the reason."""
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SERVER = os.path.join(ROOT, "agent", "app_shell", "server")
if SERVER not in sys.path:
    sys.path.insert(0, SERVER)
import shell_sql  # noqa: E402

from p87_zero_run_reason_test import PAGE, EMPTY_SHOWN, CLEAN_RUN  # noqa: E402


def says_nothing_found(shown):
    return "found nothing to act on" in shown["empty"]["en"] and "No rows match" not in str(shown)


def test_req297_must_fail_a_stub_that_ignores_the_run_summary_is_caught(monkeypatch):
    monkeypatch.setattr(shell_sql, "zero_run_checked", lambda summary: None)
    shown = shell_sql.kpi_missing(PAGE, EMPTY_SHOWN, 0, "", shell_sql.zero_run_checked(CLEAN_RUN))
    assert not says_nothing_found(shown)


def test_req297_must_keep_the_real_code_names_the_count_checked():
    shown = shell_sql.kpi_missing(PAGE, EMPTY_SHOWN, 0, "", shell_sql.zero_run_checked(CLEAN_RUN))
    assert says_nothing_found(shown) and "583" in shown["empty"]["en"]
