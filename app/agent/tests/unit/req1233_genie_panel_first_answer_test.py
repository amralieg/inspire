import os
import sys
import types

TESTS = os.path.dirname(os.path.abspath(__file__))
SERVER = os.path.join(os.path.dirname(os.path.dirname(TESTS)), "agent", "app_shell", "server")
if SERVER not in sys.path:
    sys.path.insert(0, SERVER)

import shell_core  # noqa: E402
import shell_db  # noqa: E402

TABLE = ("The first in line is Jimmy Cross.\n\n"
         "| Rank | Customer | Match score |\n|---|---|--:|\n| 1 | Jimmy Cross | 9.4% |\n| 2 | Ann Lee | 9.1% |\n| 3 | Bo Ray | 8.7% |\n\n- All three are in Monitor.")
ASK = "How many records need attention, and which is first?"


class Ws:
    def __init__(self, question):
        self.question = question

    def genie_message(self, space, conversation, message, row_limit=50):
        out = {"state": "done", "text": TABLE, "sql": "SELECT 1", "columns": [], "rows": [{"a": 1}], "truncated": False}
        return dict(out, question=self.question) if self.question else out


def panel_answer(question):
    shell = types.SimpleNamespace(genie_page=lambda page: {}, genie_space=lambda page: "sp", workspace=lambda headers: (Ws(question), "me"),
                                  genie_scope=lambda ws, who, page: {})
    return shell_core.Shell.genie_message(shell, {}, {"conversation_id": "c1", "message_id": "m1"})["text"]


def test_req1233_the_genie_panel_first_answer_to_a_which_is_first_question_is_a_line_not_a_table():
    answer = panel_answer(ASK)
    assert "|" not in answer and "Jimmy Cross" in answer and len(answer) < 300, answer


def test_req1233_the_genie_panel_still_shows_the_table_for_a_list_question():
    assert "| Rank |" in panel_answer("List the top 5 records, which is first?")


def test_req1233_the_workspace_genie_message_carries_the_question_it_answers():
    ws = shell_db.Workspace.__new__(shell_db.Workspace)
    ws.call = lambda method, path, body=None: {"status": "COMPLETED", "content": ASK, "attachments": [{"text": {"content": "ok"}}]}
    assert ws.genie_message("sp", "c1", "m1")["question"] == ASK
