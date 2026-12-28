import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "scripts"))
import conduct_check as C


def test_must_fail_REQ_0824_REQ_0829_REQ_0830_rules_run_through_the_entry(tmp_path):
    (tmp_path / "state.json").write_text('{"walk_results": [{"row": "REQ-017", "result": "partial"}], "builders": [{"name": "w", "state": "waiting", "run_id": "r1"}], "freeze": true}')
    lines = C.gates(tmp_path)["coord_conduct_check"]
    assert any(l.startswith("REQ-0824 walk REQ-017") for l in lines)
    assert any(l.startswith("REQ-0829 builder w") for l in lines)
    assert any(l.startswith("REQ-0830 freeze") for l in lines)
    (tmp_path / "state.json").write_text('{"walk_results": [{"row": "REQ-017", "result": "partial", "sent_back_to": "b"}], "builders": [{"name": "w", "state": "waiting", "run_id": "r1", "waiting_on": "r2"}], "freeze": true, "family_per_hour": 4.2, "cap": 1, "backlog": 0, "ready": [1], "refill_cron_min": 5, "hour": {"elapsed": true, "dev_merges": 1, "serverless_runs": 1}, "takeover": {"heartbeat_live": true, "builders_visible": true}, "cap_reply": {"slot_cap": 1, "titles": ["w"], "merge_planned": "03:00Z", "rc_eta": "05:00Z"}}')
    assert C.gates(tmp_path)["coord_conduct_check"] == []
