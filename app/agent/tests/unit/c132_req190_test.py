# REQ-190: Ask answers the live question "Which 5 franchises had the highest total sales last month?" on a page whose own table has franchise and
# TotalPrice (it was refused as "not related to this use case"), and still refuses what the scoped data cannot answer.
import pytest

import shell_agent
from rc2_ask_scope_test import LIVE_QUESTION, IN_SCOPE_CONTROL, live_shell, sales_page, scope_of
from v211_genie_agent_test import FakeLLM, ask, said


def test_req190_the_live_question_is_decided_by_the_scoped_columns_not_refused():
    known, scoped, tables = scope_of()
    assert shell_agent.topic_by_rule(LIVE_QUESTION, known, False, scoped, tables) == "RELATED"


def test_req190_the_live_question_gets_an_answer_even_when_the_model_check_would_say_unrelated(tmp_path):
    llm = FakeLLM([said("Franchise A led with the most sales last month.")], related=lambda body: False)
    turn = ask(live_shell(tmp_path, llm), LIVE_QUESTION, page=sales_page()["id"])
    assert turn["refused"] is False and not turn["answer"].startswith(shell_agent.OFF_TOPIC)


def test_req190_the_in_scope_control_question_still_answers(tmp_path):
    llm = FakeLLM([said("Franchise A has the most.")], related=lambda body: True)
    turn = ask(live_shell(tmp_path, llm), IN_SCOPE_CONTROL, page=sales_page()["id"])
    assert turn["refused"] is False


@pytest.mark.parametrize("question", ["What is the weather in Paris?", "Which franchises are in main.retail.stores?"])
def test_req190_a_question_the_scoped_data_cannot_answer_is_still_refused(tmp_path, question):
    llm = FakeLLM([said("A has 4.")], related=lambda body: False)
    turn = ask(live_shell(tmp_path, llm), question, page=sales_page()["id"])
    assert turn["refused"] is True and turn["answer"].startswith(shell_agent.OFF_TOPIC)
