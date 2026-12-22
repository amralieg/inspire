"""REQ-219: a Genie question about a split by payment method is asked of Genie in the person's own words, never widened to another split."""
from v211_genie_agent_test import AgentWorkspace, FakeLLM, agent_shell, ask, said, tool_call, topic_of
import shell_agent


def test_req219_the_agent_is_told_to_keep_every_narrowing_word_and_never_split_by_a_different_field():
    assert "keep every word of the person's question that narrows it" in shell_agent.SYSTEM
    assert "never widen the question" in shell_agent.SYSTEM


def test_req219_genie_receives_the_payment_method_split_exactly_as_asked(tmp_path):
    question = "How many failed records are there by payment method?"
    llm = FakeLLM([tool_call("ask_genie", {"question": question}), said("Card 18, cash 3, voucher 1.")], related=topic_of)
    s, ws, _made = agent_shell(tmp_path, ws=AgentWorkspace(llm=llm))
    turn = ask(s, "Split the failed records by payment method")
    assert turn["state"] == "done"
    assert ws.genie[0][1] == question and "payment method" in ws.genie[0][1], "Genie is asked the person's split, not another one"
    assert turn["steps"][0]["text"] == f"Asked Genie: {question}"


def test_req219_the_request_sent_to_the_model_carries_the_narrowing_rule_on_the_genie_tool_and_the_system_prompt(tmp_path):
    llm = FakeLLM([said("Card 18, cash 3.")], related=topic_of)
    s, _ws, _made = agent_shell(tmp_path, ws=AgentWorkspace(llm=llm))
    ask(s, "Split the failed records by payment method")
    body = llm.main_calls()[0]
    tool = next(t["function"] for t in body["tools"] if t["function"]["name"] == "ask_genie")
    assert "Keep every word of the person's question that narrows it" in tool["description"]
    assert "never widen the question" in body["messages"][0]["content"]
