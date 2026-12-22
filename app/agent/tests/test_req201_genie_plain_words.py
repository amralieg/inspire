import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SERVER = os.path.join(os.path.dirname(HERE), "agent", "app_shell", "server")
if SERVER not in sys.path:
    sys.path.insert(0, SERVER)

import shell_agent  # noqa: E402


def test_REQ201_a_genie_answer_carries_no_sql_predicate_or_code_span():
    raw = "Genie counted 3,865 for every row of every run, where rnk = 1. Use `SELECT count(*) FROM runs` to check."
    out = shell_agent.finish_text(raw, genie=[{"sql": "", "rows": [], "scope": None, "columns": []}])
    assert "rnk" not in out and "SELECT" not in out and "=" not in out, out
    assert "3,865" in out, out


def test_REQ201_plain_prose_with_numbers_and_percent_signs_is_kept():
    text = "Books lost the most: 12 percent in 2025, up from 8 percent."
    assert shell_agent.plain_words(text) == text
