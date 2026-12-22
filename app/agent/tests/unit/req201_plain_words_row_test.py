"""REQ-201: a Genie answer carries plain words only; the scope note never leaks SQL (the row's "where rnk = 1" case).

must-keep: the real shell_agent.sql_scope. must-fail: a stub that restates the WHERE clause, the way the defect did, is caught by
the same checker.
"""
import os
import sys

import pytest

TESTS = os.path.dirname(os.path.abspath(__file__))
SERVER = os.path.join(os.path.dirname(os.path.dirname(TESTS)), "agent", "app_shell", "server")
for p in (SERVER, TESTS):
    if p not in sys.path:
        sys.path.insert(0, p)

import shell_agent  # noqa: E402

LEAKS = ("where", "rnk", "=", " and ", "status", "region", "'", "select")
ROW_SQL = "SELECT COUNT(*) AS n FROM t WHERE rnk = 1"
OTHER_SQL = "SELECT COUNT(*) FROM t WHERE status = 'open' AND region = 'East' AND is_current"


def leaked(scope_fn, sql):
    scope = scope_fn(sql).lower()
    return [x for x in LEAKS if x in scope]


def leaking_scope(sql):
    """The defect: the scope note restates the query's own filter."""
    return "every row of every run, where " + sql.split("WHERE", 1)[1].strip()


@pytest.mark.parametrize("sql", [ROW_SQL, OTHER_SQL])
def test_must_keep_real_scope_note_is_plain_words(sql):
    assert leaked(shell_agent.sql_scope, sql) == []


@pytest.mark.parametrize("sql", [ROW_SQL, OTHER_SQL])
def test_must_fail_planted_scope_note_that_restates_sql_is_caught(sql):
    assert leaked(leaking_scope, sql), "the checker must flag a note that carries SQL"
