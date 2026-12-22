import os
import sys

import pytest

HERE = os.path.dirname(os.path.abspath(__file__))
SERVER = os.path.join(os.path.dirname(os.path.dirname(HERE)), "agent", "app_shell", "server")
for p in (SERVER, HERE):
    if p not in sys.path:
        sys.path.insert(0, p)

import shell_agent  # noqa: E402
from v294_genie_short_answer_test import FIRST_TABLE  # noqa: E402

QUESTION = "How many records need attention, and which is first?"


def _first_answer_is_short(question):
    answer = shell_agent.finish_text(FIRST_TABLE, question)
    assert "|" not in answer and "Jimmy Cross" in answer and len(answer) < 300, answer


def test_req1233_which_is_first_answer_is_one_short_line():
    _first_answer_is_short(QUESTION)


def test_req1233_list_question_keeps_its_table():
    assert "| Rank |" in shell_agent.finish_text(FIRST_TABLE, "List the top 5 records, which is first?")


def test_req1233_planted_unshortened_answer_is_caught(monkeypatch):
    monkeypatch.setattr(shell_agent, "asks_one", lambda question: False)
    with pytest.raises(AssertionError):
        _first_answer_is_short(QUESTION)
