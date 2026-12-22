"""REQ-030: a page change asked twice in one change_view call is applied and shown once."""
from v211_genie_agent_test import AgentWorkspace, FakeLLM, agent_shell, ask, said, tool_call, topic_of


def test_req030_the_same_page_change_asked_twice_in_one_call_is_applied_and_shown_once(tmp_path):
    same = {"type": "filter", "filter": "region", "values": ["East"]}
    llm = FakeLLM([tool_call("change_view", {"actions": [same, dict(same)]}), said("The page now shows East.")], related=topic_of)
    s, _ws, _made = agent_shell(tmp_path, ws=AgentWorkspace(llm=llm))
    turn = ask(s, "Show me only East")
    assert [a["type"] for a in turn["actions"]] == ["filter"]
