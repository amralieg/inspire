import importlib.util
import json
import os

SCRIPTS = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "scripts")
spec = importlib.util.spec_from_file_location("coordinator_conduct_check", os.path.join(SCRIPTS, "coordinator_conduct_check.py"))
cc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cc)

NOW = "2026-12-14T13:28:00Z"


def test_req0965_selfwake_flags_an_unacted_done_builder_and_a_paused_one(tmp_path):
    state = {"now": NOW, "builders": [
        {"id": "b1", "state": "DONE", "since": "2026-12-14T13:00:00Z"},
        {"id": "b2", "state": "BLOCKED", "since": "2026-12-14T13:00:00Z", "acted_at": "2026-12-14T13:05:00Z"},
        {"id": "b3", "state": "PAUSED", "since": "2026-12-14T13:20:00Z"},
        {"id": "b4", "state": "DONE", "since": "2026-12-14T13:27:00Z"},
        {"id": "b5", "state": "RUNNING", "since": "2026-12-14T10:00:00Z"}]}
    bad = cc.selfwake_violations(state["builders"], cc.parse_time(NOW))
    assert [v.split(":")[0] for v in bad] == ["b1", "b3"]
    path = tmp_path / "s.json"
    path.write_text(json.dumps(state))
    assert cc.main([str(path)]) == 1


def test_req0965_selfwake_clean_state_passes(tmp_path):
    path = tmp_path / "s.json"
    path.write_text(json.dumps({"now": NOW, "builders": [{"id": "b2", "state": "DONE", "since": "2026-12-14T13:00:00Z", "acted_at": "2026-12-14T13:01:00Z"}]}))
    assert cc.main([str(path)]) == 0


def test_req0968_status_needs_a_run_id_and_a_hard_new_due_by_the_deadline():
    now = cc.parse_time("2026-12-14T13:41:00Z")
    asks = [
        {"id": "late", "due": "2026-12-14T13:40:00Z"},
        {"id": "ontime", "due": "2026-12-14T13:40:00Z", "reply": {"run_id": "77", "new_due": "2026-12-14T14:10:00Z"}},
        {"id": "norun", "due": "2026-12-14T13:40:00Z", "reply": {"new_due": "2026-12-14T14:10:00Z"}},
        {"id": "nodue", "due": "2026-12-14T13:40:00Z", "reply": {"run_id": "77"}},
        {"id": "open", "due": "2026-12-14T13:50:00Z"}]
    assert [v.split(":")[0] for v in cc.status_violations(asks, now)] == ["late", "norun", "nodue"]


def test_req0969_an_ask_the_fix_makes_unnecessary_must_be_withdrawn():
    asks = [{"id": "a1", "state": "OPEN", "fixed_by": "abc1234"}, {"id": "a2", "state": "WITHDRAWN", "fixed_by": "abc1234"}, {"id": "a3", "state": "OPEN"}]
    assert [v.split(":")[0] for v in cc.withdrawal_violations(asks)] == ["a1"]


def test_req0974_a_struck_or_overdue_walk_needs_a_new_due_and_an_owner():
    now = cc.parse_time("2026-12-14T14:12:00Z")
    walks = [
        {"id": "w1", "state": "STRUCK"},
        {"id": "w2", "state": "OPEN", "due": "2026-12-14T14:00:00Z", "new_due": "2026-12-14T14:45:00Z", "owner": "b9"},
        {"id": "w3", "state": "OPEN", "due": "2026-12-14T14:00:00Z", "new_due": "2026-12-14T14:45:00Z"},
        {"id": "w4", "state": "STRUCK", "new_due": "2026-12-14T14:45:00Z", "parallel_profile": "my-gcp"},
        {"id": "w5", "state": "OPEN", "due": "2026-12-14T15:00:00Z"}]
    assert [v.split(":")[0] for v in cc.walk_due_violations(walks, now)] == ["w1", "w3"]


def test_req0975_a_branch_with_clean_ci_must_be_merged():
    branches = [{"id": "grantfix", "ci": "PASS"}, {"id": "valnodata", "ci": "PASS", "merged": True}, {"id": "upg9", "ci": "FAIL"}, {"id": "x", "ci": "RUNNING"}]
    assert [v.split(":")[0] for v in cc.merge_violations(branches)] == ["grantfix"]


def test_req0980_a_received_rollover_needs_a_go_and_the_old_coordinator_closed():
    rolls = [{"id": "r1", "from": "C73", "go_sent": True, "old_closed": True}, {"id": "r2", "from": "C73", "go_sent": True}, {"id": "r3", "from": "C73"}]
    assert [v.split(":")[0] for v in cc.rollover_violations(rolls)] == ["r2", "r3"]
