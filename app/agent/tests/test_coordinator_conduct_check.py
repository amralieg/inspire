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
