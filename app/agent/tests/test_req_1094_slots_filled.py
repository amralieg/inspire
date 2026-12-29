import os
import sys

SCRIPTS = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "scripts")
sys.path.insert(0, SCRIPTS)
import coord_conduct_check as K
import governance_ops_check as G


def lines(state, prefix="REQ-1094"):
    return [l for l in K.violations(state) if l.startswith(prefix)]


def test_a_tick_below_14_of_14_is_named_a_strike_and_a_red_row_and_14_of_14_is_clean():
    assert lines({"tick": {"at": "04:00Z", "live": 13, "want": 14}}) == [
        "REQ-1094 tick at 04:00Z has 13 of 14 builders live: a strike and a red row"]
    assert lines({"tick": {"at": "04:05Z", "live": 14, "want": 14}}) == []
    assert lines({"tick": {"at": "04:10Z", "live": 0}}) == ["REQ-1094 tick at 04:10Z has 0 of 14 builders live: a strike and a red row"]


def test_a_builder_waiting_over_5_minutes_is_told_to_hand_its_run_id_over_and_close_and_a_closed_one_is_not_flagged():
    waiting = {"name": "x", "state": "waiting", "run_id": "7", "waiting_on": "ci", "waiting_s": 301}
    assert lines({"builders": [waiting]}) == ["REQ-1094 builder x has waited 301s; hand its run id over and close it"]
    assert lines({"builders": [dict(waiting, waiting_s=300)]}) == []
    assert lines({"builders": [dict(waiting, state="closed")]}) == []


def test_the_ready_queue_wants_14_briefs_by_default():
    assert G.ready_queue_lines({"ready": ["b"] * 13}) == ["REQ-1096 ready queue 13 of 14"]
    assert G.ready_queue_lines({"ready": ["b"] * 14}) == []


def test_refill_comes_first_a_free_slot_with_work_waiting_and_no_refill_dispatched_is_a_violation():
    done = {"reports": [{"name": "r", "status": "done"}], "free_slots": 1, "backlog": 3}
    assert "REQ-1312 builders finished, slots are free and work waits, but no refill was dispatched" in K.violations(done)
    assert not [l for l in K.violations(dict(done, refill_dispatched=True)) if l.startswith("REQ-1312")]
    fleet = {"cap": 14, "backlog": 5, "ready": ["b"] * 14, "refill_cron_min": 5, "builders": [{"name": "a", "state": "running"}]}
    assert any("1 of 14 builder slots live with work waiting; refill" in l for l in K.violations(fleet))
    assert not any("builder slots live with work waiting" in l for l in K.violations(dict(fleet, backlog=0)))
