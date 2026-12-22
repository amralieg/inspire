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
