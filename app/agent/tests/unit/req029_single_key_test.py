"""REQ-029: fix this shows option buttons even when the model names the one record as a bare key."""
from v144_app_data_test import current
from v211_genie_agent_test import AgentWorkspace, FakeLLM, agent_shell, ask, said, tool_call, topic_of


def test_req029_a_single_record_key_given_as_text_still_shows_the_option_buttons(tmp_path):
    llm = FakeLLM([tool_call("offer_actions", {"record_keys": "k1"}), said("Pick one of the buttons.")], related=topic_of)
    s, _ws, _made = agent_shell(tmp_path, ws=AgentWorkspace(llm=llm, current=[current("k1", "run", "run 7", version="101")]))
    turn = ask(s, "fix this", record_key="k1")
    assert [row["record_key"] for row in turn["offers"]["rows"]] == ["k1"]
