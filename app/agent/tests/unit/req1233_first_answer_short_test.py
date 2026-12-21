# REQ-1233 (REQ-028): the Genie panel first answer is a line, never a table of rows, for a which-is-first question; a list question keeps its table.
import os
import sys

TESTS = os.path.dirname(os.path.abspath(__file__))
SERVER = os.path.join(os.path.dirname(os.path.dirname(TESTS)), "agent", "app_shell", "server")
if SERVER not in sys.path:
    sys.path.insert(0, SERVER)

import shell_agent  # noqa: E402

FIRST_TABLE = ("None of the 267 customers needs action, so the first in line is Jimmy Cross.\n\n"
               "| Rank | Customer | Match score | Status |\n|---|---|--:|---|\n| 1 | Jimmy Cross | 9.4% | Monitor |\n| 2 | Ann Lee | 9.1% | Monitor |\n"
               "| 3 | Bo Ray | 8.7% | Monitor |\n| 4 | Cy Fox | 8.2% | Monitor |\n| 5 | Di Poe | 7.9% | Monitor |\n\n- All five are in the Monitor tier.")


def test_req1233_a_which_is_first_question_gets_a_line_not_a_table_of_five_rows():
    q1 = "How many records need attention, and which is first?"
    answer = shell_agent.finish_text(FIRST_TABLE, q1)
    assert "|" not in answer and "Jimmy Cross" in answer and len(answer) < 300, answer


def test_req1233_a_list_question_still_gets_its_table():
    for q in ["Show a table of 5 customer records with their name, match score and status.", "List the top 5 records, which is first?", "Ranked?"]:
        assert "| Rank |" in shell_agent.finish_text(FIRST_TABLE, q), q
