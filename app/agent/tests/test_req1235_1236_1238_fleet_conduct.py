import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "scripts"))
import conduct_check as C


def lines(tmp_path, state):
    (tmp_path / "state.json").write_text(json.dumps(state))
    return C.gates(tmp_path)["coord_conduct_check"]


def test_req1245_real_shaped_state_without_cap_fields_fails_with_a_named_reason(tmp_path):
    found = lines(tmp_path, {"builders": [], "slots": {"ready": ["a"], "ready_min": 14}})
    assert any("REQ-1245" in v and "omits backlog, refill_cron_min" in v for v in found)


def test_req1238_slots_ready_below_ready_min_is_flagged(tmp_path):
    found = lines(tmp_path, {"builders": [], "backlog": 0, "refill_cron_min": 5, "slots": {"ready": ["a"], "ready_min": 14}})
    assert any("REQ-1238" in v and "1 of 14 ready briefs" in v for v in found)


def test_req1236_refill_cron_over_5_min_is_flagged_on_real_state(tmp_path):
    found = lines(tmp_path, {"builders": [], "backlog": 0, "refill_cron_min": 15, "slots": {"ready": list(range(14)), "ready_min": 14}})
    assert any("REQ-1236" in v and "every 15 min" in v for v in found)


def test_req1235_slots_ready_at_ready_min_passes(tmp_path):
    found = lines(tmp_path, {"builders": [], "backlog": 0, "refill_cron_min": 5, "slots": {"ready": list(range(14)), "ready_min": 14}})
    assert [v for v in found if "REQ-1245" in v or "REQ-1238" in v or "REQ-1236" in v] == []


def test_req1245_empty_state_json_runs_no_fleet_check(tmp_path):
    assert lines(tmp_path, {}) == []


def test_req1096_ready_target_is_slots_ready_min_not_the_builder_cap(tmp_path):
    state = {"builders": [{"name": "a", "state": "running", "run_id": "r"}], "cap": 3, "backlog": 1, "refill_cron_min": 5, "slots": {"ready": [1, 2, 3], "ready_min": 14}}
    found = lines(tmp_path, state)
    assert any("3 of 14 ready briefs" in v for v in found)
    assert any("1 of 3 builder slots" in v for v in found)


def test_req1245_cap_is_not_taken_from_ready_min_when_work_waits(tmp_path):
    state = {"builders": [], "backlog": 2, "refill_cron_min": 5, "slots": {"ready": list(range(14)), "ready_min": 14}}
    found = lines(tmp_path, state)
    assert any("omits cap" in v for v in found)
    assert not any("builder slots" in v for v in found)
