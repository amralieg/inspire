"""REQ-257: Unmerge, a per-record owner clear and a per-row Reopen update the row in place. records/act returns the written rows in the list's
own row shape, so the web patches them and no list reload follows the action."""
from v141_app_shell_test import call
from v144_app_data_test import EDITOR, current
from v211_genie_agent_test import AgentWorkspace, FakeLLM, agent_shell


def _act(tmp_path, after, values, action):
    s, ws, _made = agent_shell(tmp_path, ws=AgentWorkspace(llm=FakeLLM([]), current=[after]))
    body = {"page": "n01_u05", "record_keys": ["k1"], "seen": {"k1": "101"}, "values": values, "action": action, "rows": True}
    status, out = call(s, "POST", "records/act", headers=EDITOR, body=body)
    assert status == 200 and out["written"] == ["k1"], out
    return out


def test_an_owner_clear_returns_the_row_with_no_owner(tmp_path):
    after = current("k1", "action", "a@example.com", {"action_owner": None, "action_status": "In progress"}, version="102")
    out = _act(tmp_path, after, {"action_owner": ""}, "update")
    assert out["rows"] == [{"record_key": "k1", "_inspire_version": "102", "_inspire_owner": None, "_inspire_status": "In progress",
                            "_inspire_choice": None, "_inspire_snooze": None}], "the owner clear changes the row in place"


def test_a_reopen_returns_the_row_back_to_new(tmp_path):
    after = current("k1", "action", "a@example.com", {"action_status": "New"}, version="103")
    out = _act(tmp_path, after, {"action_status": "New", "note": "Reopened"}, "update")
    (row,) = out["rows"]
    assert row["record_key"] == "k1" and row["_inspire_status"] == "New" and row["_inspire_version"] == "103"


def test_a_merge_returns_its_choice_so_the_merge_tab_row_can_show_unmerge(tmp_path):
    after = current("k1", "action", "a@example.com", {"action_status": "Done", "action_choice": "merge"}, version="104")
    out = _act(tmp_path, after, {"action_status": "Done"}, "done")
    (row,) = out["rows"]
    assert row["_inspire_status"] == "Done" and row["_inspire_choice"] == "merge" and row["_inspire_version"] == "104"


def test_the_rows_ask_rides_a_header_so_the_act_body_keeps_the_contract_shape(tmp_path):
    after = current("k1", "action", "a@example.com", {"action_status": "Done"}, version="105")
    s, ws, _made = agent_shell(tmp_path, ws=AgentWorkspace(llm=FakeLLM([]), current=[after]))
    body = {"page": "n01_u05", "record_keys": ["k1"], "seen": {"k1": "101"}, "values": {"action_status": "Done"}}
    status, out = call(s, "POST", "records/act", headers=dict(EDITOR, **{"x-inspire-rows": "1"}), body=body)
    assert status == 200 and [r["record_key"] for r in out["rows"]] == ["k1"], out
