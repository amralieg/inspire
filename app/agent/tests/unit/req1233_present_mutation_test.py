"""REQ-1233 (PRESENT): the Genie panel's first answer to a "which is first" question is a short line, not a table of rows.

The behaviour is already in shell_agent.finish_text (proved by v294_genie_short_answer_test.py). This file adds the planted
must-fail: a stub shaper that leaves the long table in place is caught by the same check the real module passes.
"""
import os
import sys

TESTS = os.path.dirname(os.path.abspath(__file__))
SERVER = os.path.join(os.path.dirname(os.path.dirname(TESTS)), "agent", "app_shell", "server")
for path in (SERVER, TESTS):
    if path not in sys.path:
        sys.path.insert(0, path)

import shell_agent  # noqa: E402
from v294_genie_short_answer_test import FIRST_TABLE  # noqa: E402

QUESTION = "How many records need attention, and which is first?"
LIST_QUESTION = "Show a table of 5 customer records with their name, match score and status."


def check_first_answer_is_short(finish_text):
    answer = finish_text(FIRST_TABLE, QUESTION)
    assert "|" not in answer and "Jimmy Cross" in answer and len(answer) < 300, answer
    assert "| Rank |" in finish_text(FIRST_TABLE, LIST_QUESTION), "a list question must keep its table"


class _BrokenShaper:
    """Stub of shell_agent with the shortening removed: every answer is returned as written (613+ chars, a five-row table)."""

    @staticmethod
    def finish_text(text, _question):
        return text


def test_req1233_must_keep_real_shaper_gives_a_line_for_which_is_first_and_a_table_for_a_list():
    check_first_answer_is_short(shell_agent.finish_text)


def test_req1233_planted_unshortened_answer_is_caught():
    try:
        check_first_answer_is_short(_BrokenShaper.finish_text)
    except AssertionError as err:
        assert "Rank" in str(err) or "|" in str(err)
        return
    raise AssertionError("the planted shaper that keeps the five-row table was not caught")
