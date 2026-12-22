import pathlib
import sys

_server = str(pathlib.Path(__file__).resolve().parents[2] / "agent" / "app_shell" / "server")
if _server not in sys.path:
    sys.path.insert(0, _server)

import shell_agent  # noqa: E402


class _Shell:
    def genie_scope(self, *args):
        return None


class _Agent:
    shell = _Shell()

    def __init__(self, replies):
        self.replies, self.asked = list(replies), []

    def complete(self, ws, who, turn, body):
        self.asked.append(body["messages"][-1]["content"])
        return {"content": self.replies.pop(0)}


def _answer(replies):
    agent = _Agent(replies[1:])
    turn = shell_agent.Turn("u", "p1")
    job = {"page": {}, "question": "Which 5 franchises had the highest total sales last month?", "key_numbers": [], "genie": []}
    out = shell_agent.Agent.final_answer(agent, None, "u", turn, job, [{"role": "user", "content": job["question"]}], replies[0])
    return out, agent


def test_an_in_scope_question_answered_not_related_is_asked_again_and_answered():
    out, agent = _answer(["This is not related to this use case.", "The top 5 franchises were A, B, C, D and E."])
    assert "franchises were A" in out and "not related" not in out
    assert agent.asked == [shell_agent.SCOPED_NOTE]


def test_a_real_answer_is_not_asked_again():
    out, agent = _answer(["The top 5 franchises were A, B, C, D and E."])
    assert agent.asked == [] and "franchises were A" in out


def test_says_unrelated_ignores_a_long_answer_that_quotes_the_phrase():
    assert shell_agent.says_unrelated("This is not related to this use case")
    assert not shell_agent.says_unrelated("x " * 300 + "not related to this use case")
