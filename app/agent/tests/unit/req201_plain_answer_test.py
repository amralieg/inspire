import os
import sys

TESTS = os.path.dirname(os.path.abspath(__file__))
SERVER = os.path.join(os.path.dirname(os.path.dirname(TESTS)), "agent", "app_shell", "server")
if SERVER not in sys.path:
    sys.path.insert(0, SERVER)

import shell_agent  # noqa: E402


def test_an_answer_carries_no_sql_predicate():
    out = shell_agent.finish_text("Genie counted 3,865 for every row of every run, where rnk = 1.")
    assert "rnk" not in out and "where" not in out.lower()
    assert "3,865" in out


def test_a_table_row_and_ordinary_prose_are_kept():
    text = "Revenue fell where demand weakened.\n\n| a | b |\n|---|---|\n| where x = 1 | 2 |"
    out = shell_agent.drop_sql_fragments(text)
    assert out == text
