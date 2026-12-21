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


def test_req219_a_follow_up_in_the_same_conversation_names_its_own_split_and_drops_the_earlier_one():
    from v141_app_shell_test import FakeResponse, workspace
    ws, session = workspace([FakeResponse(payload={"message_id": "m2"})])
    ws.genie_ask("sp1", "How many failed records are there by payment method?", "c1")
    sent = session.calls[0]["body"]["content"]
    assert session.calls[0]["url"].endswith("/conversations/c1/messages")
    assert sent.startswith("How many failed records are there by payment method?"), "the person's words come first, unchanged"
    assert "payment method" in sent.split("?", 1)[1] and "ignore any earlier split" in sent, "Genie is told to split only by the named field"
    ws, session = workspace([FakeResponse(payload={"conversation_id": "c9", "message_id": "m1"})])
    ws.genie_ask("sp1", "How many failed records are there by payment method?")
    assert session.calls[0]["body"]["content"] == "How many failed records are there by payment method?", "a first question is sent verbatim"
    ws, session = workspace([FakeResponse(payload={"message_id": "m3"})])
    ws.genie_ask("sp1", "and last month?", "c1")
    assert session.calls[0]["body"]["content"] == "and last month?", "a follow-up that names no split carries on as before"
