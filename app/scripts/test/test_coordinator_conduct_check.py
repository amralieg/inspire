import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import coordinator_conduct_check as cc


def test_a_merge_claim_must_quote_the_remote_sha(tmp_path):
    assert cc.merge_claims_without_sha(["merged py7env", "merged dev 971037cca (ls-remote)", "walk launched"]) == ["merged py7env"]
    f = tmp_path / "beat.txt"
    f.write_text("merged py7env\n")
    assert cc.main(["merges", str(f)]) == 1
    f.write_text("merged dev 971037cca (ls-remote)\n")
    assert cc.main(["merges", str(f)]) == 0


def test_a_beat_log_is_stale_past_its_interval(tmp_path):
    from datetime import datetime, timezone
    now = datetime(2026, 12, 14, 20, 15, tzinfo=timezone.utc)
    assert cc.stale_beat_minutes(["2026-12-14T19:06Z beat 68"], now, 30) == 69
    assert cc.stale_beat_minutes(["2026-12-14T19:06Z beat 68", "2026-12-14T20:00Z beat 69"], now, 30) is None
    assert cc.stale_beat_minutes([], now, 30) == float("inf")
    f = tmp_path / "beats.txt"
    f.write_text("2026-12-14T19:06Z beat 68\n")
    assert cc.main(["beats", str(f), "2026-12-14T20:15Z", "30"]) == 1
    f.write_text("2026-12-14T20:10Z beat 69\n")
    assert cc.main(["beats", str(f), "2026-12-14T20:15Z", "30"]) == 0


def test_a_sweep_must_act_on_every_done_blocked_or_stalled_builder_and_never_pause(tmp_path):
    items = [
        {"id": "a", "state": "DONE", "action": "merged 971037cca"},
        {"id": "b", "state": "BLOCKED"},
        {"id": "c", "state": "stalled", "action": ""},
        {"id": "d", "state": "WORKING"},
        {"id": "e", "state": "WORKING", "paused": True},
    ]
    assert cc.unacted_sweep(items) == ["b", "c", "e"]
    f = tmp_path / "sweep.json"
    import json
    f.write_text(json.dumps(items))
    assert cc.main(["sweep", str(f)]) == 1
    f.write_text(json.dumps(items[:1] + items[3:4]))
    assert cc.main(["sweep", str(f)]) == 0


def test_a_refill_reply_must_say_live_n_of_target_and_reach_the_target(tmp_path):
    assert cc.live_shortfall("refilled. LIVE 14/14", 14) == 0
    assert cc.live_shortfall("LIVE 11/14 after refill", 14) == 3
    assert cc.live_shortfall("refilled to full", 14) == 14
    assert cc.live_shortfall("LIVE 10/10", 14) == 14
    f = tmp_path / "reply.txt"
    f.write_text("LIVE 11/14")
    assert cc.main(["live", str(f), "14"]) == 1
    f.write_text("LIVE 14/14")
    assert cc.main(["live", str(f), "14"]) == 0


def test_a_changed_acceptance_check_needs_an_opus_ruling_id(tmp_path):
    items = [
        {"check": "R01 Open App link", "changed": True, "ruling": ""},
        {"check": "R02", "changed": True, "ruling": "Opus D-G46-9"},
        {"check": "R03", "changed": False},
    ]
    assert cc.unruled_check_changes(items) == ["R01 Open App link"]
    f = tmp_path / "checks.json"
    import json
    f.write_text(json.dumps(items))
    assert cc.main(["checks", str(f)]) == 1
    f.write_text(json.dumps(items[1:]))
    assert cc.main(["checks", str(f)]) == 0


def test_a_run_live_past_its_limit_must_have_a_cancel_requested(tmp_path):
    runs = [
        {"id": "a", "state": "RUNNING", "minutes": 95},
        {"id": "b", "state": "RUNNING", "minutes": 95, "cancel_requested": True},
        {"id": "c", "state": "RUNNING", "minutes": 10},
        {"id": "d", "state": "TERMINATED", "minutes": 400},
    ]
    assert cc.stuck_runs(runs, 60) == ["a"]
    f = tmp_path / "runs.json"
    import json
    f.write_text(json.dumps(runs))
    assert cc.main(["runs", str(f), "60"]) == 1
    f.write_text(json.dumps(runs[1:]))
    assert cc.main(["runs", str(f), "60"]) == 0


def test_an_ended_walk_must_not_still_owe_its_cleanup(tmp_path):
    walks = [
        {"id": "a", "state": "PASS", "cleanup": "owed"},
        {"id": "b", "state": "WAITING", "cleanup": "owed"},
        {"id": "c", "state": "DONE", "cleanup": "done"},
        {"id": "d", "state": "blocked", "cleanup": "owed"},
    ]
    assert cc.owed_cleanup(walks) == ["a", "d"]
    f = tmp_path / "walks.json"
    import json
    f.write_text(json.dumps(walks))
    assert cc.main(["walks", str(f)]) == 1
    f.write_text(json.dumps(walks[1:3]))
    assert cc.main(["walks", str(f)]) == 0
