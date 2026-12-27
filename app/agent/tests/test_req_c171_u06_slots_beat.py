import json
import os
import sys

SCRIPTS = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "scripts")
sys.path.insert(0, SCRIPTS)
import builder_sweep as B
import conduct_check as C
import coord_conduct_check as K
import governance_ops_check as G

NOW = 10_000


def feat(i, state="running", kind="feature"):
    return {"id": i, "state": state, "kind": kind, "started": 0, "last_push": NOW}


def test_must_fail_REQ_1096_ready_queue_defaults_to_14_when_no_minimum_is_given():
    assert G.ready_queue_lines({"ready": ["a"] * 3}) == ["REQ-1096 ready queue 3 of 14"]
    assert G.ready_queue_lines({"ready": ["a"] * 14}) == []


def test_must_fail_REQ_1096_state_with_no_slots_is_not_a_ready_queue_violation(tmp_path):
    assert G.ready_queue_lines({}) == []
    assert G.violations({}, NOW) == []
    assert C.main(["conduct_check.py", "gates", str(tmp_path)]) == 0
    assert G.violations({"slots": {"ready": []}}, NOW) == ["REQ-1096 ready queue 0 of 14"]


def test_must_fail_REQ_0901_fewer_than_four_feature_builders_with_work_waiting():
    three = [feat(i) for i in "abc"] + [feat("d", kind="fix")]
    assert B.below_feature_floor(three, NOW) == 1
    assert B.below_feature_floor(three + [feat("e")], NOW) == 0
    found = C.state_gates({"builders": three, "backlog": 5}, NOW)["builder_sweep"]
    assert any(l.startswith("REQ-0901 1 feature builders missing of 4") for l in found)
    assert not any(l.startswith("REQ-0901") for l in C.state_gates({"builders": three, "backlog": 0}, NOW)["builder_sweep"])


def test_must_fail_REQ_0910_beat_needs_three_features_with_run_id_and_eta_and_green_lanes_merge():
    full = [{"name": n, "run_id": "1", "eta": "02:00Z"} for n in "abc"]
    assert not any(l.startswith("REQ-0910") for l in K.violations({"beat": {"sent": True, "features": full}}))
    short = K.violations({"beat": {"sent": True, "features": full[:2]}})
    assert any(l.startswith("REQ-0910 beat names 2 features") for l in short)
    noeta = K.violations({"beat": {"sent": True, "features": full[:2] + [{"name": "c", "run_id": "9"}]}})
    assert any("missing on c" in l for l in noeta)
    lane = K.violations({"lanes": [{"name": "L", "ci": "green"}]})
    assert any(l.startswith("REQ-0910 lane L is green and not merged") for l in lane)
    assert not any(l.startswith("REQ-0910") for l in K.violations({"lanes": [{"name": "L", "ci": "green", "merged_sha": "a" * 40}]}))


def test_must_fail_REQ_1094_tick_below_14_is_a_strike_and_waiting_over_5_min_is_closed():
    assert any(l.startswith("REQ-1094 tick at 04:00Z has 12 of 14") for l in K.violations({"tick": {"at": "04:00Z", "live": 12, "want": 14}}))
    assert not any(l.startswith("REQ-1094") for l in K.violations({"tick": {"at": "04:00Z", "live": 14, "want": 14}}))
    w = K.violations({"builders": [{"name": "x", "state": "waiting", "run_id": "1", "waiting_on": "ci", "waiting_s": 301}]})
    assert any(l.startswith("REQ-1094 builder x has waited 301s") for l in w)
    assert not any(l.startswith("REQ-1094") for l in K.violations({"builders": [{"name": "x", "state": "waiting", "run_id": "1", "waiting_on": "ci", "waiting_s": 300}]}))


def test_must_fail_REQ_1095_go_slots_refilled_within_5_minutes():
    go = {"t": "2026-12-14T23:30", "kind": "go", "live": 7, "slots": 7}
    ok = {"t": "2026-12-14T23:34", "kind": "refill", "live": 14}
    late = {"t": "2026-12-14T23:37", "kind": "refill", "live": 14}
    assert C.go_refill_late([go, ok], None) == []
    assert C.go_refill_late([go, late], None) == ["REQ-1095 go at 2026-12-14T23:30: 7 slots not refilled within 5 min"]
    assert any(l.startswith("REQ-1095") for l in C.violations([go, late], go_refill_late=None))
