import os
import sys

import pytest

TESTS = os.path.dirname(os.path.abspath(__file__))
SERVER = os.path.join(os.path.dirname(os.path.dirname(TESTS)), "agent", "app_shell", "server")
if SERVER not in sys.path:
    sys.path.insert(0, SERVER)

import shell_agent  # noqa: E402

LEAKS = ("where", "rnk", "=", " and ", "status", "region", "'", "select")
SQLS = ["SELECT COUNT(*) AS n FROM t WHERE rnk = 1 AND is_current",
        "SELECT COUNT(*) AS n FROM t WHERE status = 'open' AND region = 'East' AND _inspire_run = 'latest'"]


def genie(sql):
    return {"state": "done", "sql": sql, "columns": [{"name": "n", "type": "BIGINT"}], "rows": [{"n": 3865}]}


@pytest.mark.parametrize("sql", SQLS)
def test_the_note_under_a_genie_answer_is_plain_words(sql):
    _clashes, notes = shell_agent.number_scopes("Genie counted 3,865 for every row.", "How many?", [], [genie(sql)])
    assert notes and notes[0].startswith("Genie counted 3,865 ")
    for leak in LEAKS:
        assert leak not in notes[0].lower(), f"{leak!r} leaked into {notes[0]!r}"


@pytest.mark.parametrize("sql", SQLS)
def test_the_clash_line_between_the_page_and_genie_is_plain_words(sql):
    item = {"label": "Rows", "value": 120, "scope": "Region: East"}
    clashes, _notes = shell_agent.number_scopes("Rows are 3,865.", "How many rows?", [item], [genie(sql)])
    assert clashes and "Genie counted 3,865" in clashes[0]
    for leak in LEAKS:
        assert leak not in clashes[0].lower().split("genie counted", 1)[1], f"{leak!r} leaked into {clashes[0]!r}"
