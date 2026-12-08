"""REQ-029: Genie acts on rows. "fix this" shows option buttons; a click (or a propose_action call) shows a confirm card and saves only on the person's click."""
from v141_app_shell_test import call
from v144_app_data_test import EDITOR, current
from v211_genie_agent_test import AgentWorkspace, FakeLLM, agent_shell, ask, said, tool_call, topic_of


def test_req029_fix_this_shows_option_buttons_and_a_click_saves_only_after_the_confirm_card(tmp_path):
    llm = FakeLLM([tool_call("offer_actions", {}), said("Pick one of the buttons.")], related=topic_of)
    s, ws, _made = agent_shell(tmp_path, ws=AgentWorkspace(llm=llm, current=[current("k1", "run", "run 7", version="101")]))
    turn = ask(s, "fix this", record_key="k1")
    assert turn["offers"]["actions"] == ["done", "not_an_issue", "snooze", "assign"], "option buttons: mark done and the others"
    assert [row["record_key"] for row in turn["offers"]["rows"]] == ["k1"]
    assert turn["confirm"] is None and ws.queries("MERGE INTO") == [], "showing buttons saves nothing"
    status, out = call(s, "POST", "agent/prepare", headers=EDITOR, body={"page": "n01_u05", "action": "done", "record_keys": ["k1"]})
    confirm = out["confirm"]
    assert status == 200 and confirm["label"] == "Mark done" and confirm["route"] == "records/act"
    assert ws.queries("MERGE INTO") == [], "the confirm card is shown before anything is saved"
    status, written = call(s, "POST", confirm["route"], headers=EDITOR, body=confirm["body"])
    assert status == 200 and written["written"] == ["k1"] and len(ws.queries("MERGE INTO")) == 1, "the click on the card saves"


def test_req029_propose_action_in_a_turn_hands_back_a_confirm_card_and_never_writes(tmp_path):
    llm = FakeLLM([tool_call("propose_action", {"action": "done", "record_keys": ["k1"]}), said("Confirm below.")], related=topic_of)
    s, ws, _made = agent_shell(tmp_path, ws=AgentWorkspace(llm=llm, current=[current("k1", "run", "run 7", version="101")]))
    turn = ask(s, "mark k1 done", record_key="k1")
    assert turn["confirm"]["label"] == "Mark done" and [r["record_key"] for r in turn["confirm"]["rows"]] == ["k1"]
    assert turn["steps"][-1]["text"].endswith("waiting for your confirmation")
    assert ws.queries("MERGE INTO") == []
