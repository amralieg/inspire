"""REQ-030: Genie is more active and controls the page: change_view changes filters and sort, and next-step chips change the page."""
from v211_genie_agent_test import AgentWorkspace, FakeLLM, agent_shell, ask, said, tool_call, topic_of
from v263_genie_offers_next_test import rows_ws


def test_req030_genie_changes_the_page_filters_and_sort_and_the_turn_carries_undoable_view_actions(tmp_path):
    llm = FakeLLM([tool_call("change_view", {"actions": [{"type": "filter", "filter": "region", "values": ["East"]},
                                                         {"type": "sort", "target": "records", "key": "value", "dir": "desc"}]}),
                   said("The page now shows East, largest loss first.")], related=topic_of)
    s, _ws, _made = agent_shell(tmp_path, ws=AgentWorkspace(llm=llm))
    turn = ask(s, "Show me only East, biggest first")
    assert [a["type"] for a in turn["actions"]] == ["filter", "sort"]
    assert turn["actions"][0]["values"] == ["East"] and turn["actions"][1]["dir"] == "desc"
    assert turn["steps"][-1]["text"] == "Filtered to Region = East; Sorted the list by value, largest first"


def test_req030_a_grounded_answer_ends_with_next_step_chips_that_each_carry_a_page_change(tmp_path):
    llm = FakeLLM([tool_call("find_records", {}), said("Item 1 needs action first.")], related=topic_of)
    s, _ws, _made = agent_shell(tmp_path, ws=rows_ws(llm))
    turn = ask(s, "Which record needs action first?")
    assert turn["next"], "the answer offers next steps"
    for step in turn["next"]:
        assert step["label"] and step["actions"], "a chip with no page change would only be text"
    assert turn["next"][0]["actions"] == [{"type": "open_record", "page": "n01_u05", "record_key": "k1"}]
