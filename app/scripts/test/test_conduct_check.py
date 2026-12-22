import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import conduct_check as C

NOW = datetime(2026, 12, 14, 0, 29, tzinfo=timezone.utc)


def test_state_times_ahead_of_utc_are_flagged_and_current_ones_pass():
    assert C.stamps_ahead("beat 2026-12-14T00:45Z and 2026-12-14 00:10", NOW) == ["2026-12-14T00:45Z"]
    assert C.stamps_ahead("beat 2026-12-14T00:30Z", NOW) == []


def test_an_hour_over_sixteen_dollars_is_flagged():
    assert C.burn_over([("00h", 15.9), ("01h", 16.01)]) == [("01h", 16.01)]
    assert C.burn_over([("00h", 16.0)]) == []


def test_a_bundled_merge_is_flagged_and_a_single_lane_merge_passes():
    merges = [("a", 3, "Merge lanes x y z"), ("b", 2, "Merge lane x bundle"), ("c", 2, "Merge lane x")]
    assert C.bundled_merges(merges) == ["a", "b"]


def test_a_missed_deadline_is_flagged_whether_late_or_never_done():
    assert C.deadline_missed("2026-12-14T01:30Z", None, datetime(2026, 12, 14, 1, 31, tzinfo=timezone.utc))
    assert C.deadline_missed("2026-12-14T01:30Z", "2026-12-14T01:45Z", NOW)
    assert not C.deadline_missed("2026-12-14T01:30Z", "2026-12-14T01:10Z", NOW)
    assert not C.deadline_missed("2026-12-14T01:30Z", None, NOW)


def test_cli_exits_one_on_a_violation_and_zero_when_clean(tmp_path, capsys):
    assert C.main(["burn", "--hour", "h", "20"]) == 1
    assert C.main(["burn", "--hour", "h", "5"]) == 0
    f = tmp_path / "state.md"
    f.write_text("at 2999-01-01T00:00Z")
    assert C.main(["state-times", str(f)]) == 1


def test_on_dev_flags_a_commit_that_is_not_on_the_branch(tmp_path):
    def g(*a):
        subprocess.run(["git", "-C", str(tmp_path), *a], check=True, capture_output=True)
    g("init", "-q")
    g("-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "--allow-empty", "-m", "x")
    sha = subprocess.run(["git", "-C", str(tmp_path), "rev-parse", "HEAD"], capture_output=True, text=True).stdout.strip()
    assert C.main(["on-dev", sha, "--repo", str(tmp_path)]) == 1


def test_a_beat_line_with_a_null_or_missing_count_is_flagged():
    lines = ['{"counts": {"a": 1, "b": 0}}', '{"counts": {"a": null}}', '{"beat": 3}']
    assert C.null_beats(lines) == [2, 3]


def test_a_finished_or_stalled_row_not_acted_on_within_ten_minutes_is_flagged():
    ev = [
        {"id": "late", "state": "DONE", "seen": "2026-12-14T01:00Z", "acted": "2026-12-14T01:15Z"},
        {"id": "never", "state": "STALL", "seen": "2026-12-14T01:00Z"},
        {"id": "ok", "state": "BLOCKED", "seen": "2026-12-14T01:00Z", "acted": "2026-12-14T01:09Z"},
        {"id": "running", "state": "RUNNING", "seen": "2026-12-14T00:00Z"},
    ]
    assert C.unacted(ev, datetime(2026, 12, 14, 1, 30, tzinfo=timezone.utc)) == ["late", "never"]


def test_idle_builders_a_short_live_count_and_session_closing_mistakes_are_flagged():
    rows = [
        {"id": "w", "live": True, "idle_min": 39},
        {"id": "f", "live": False, "state": "DONE", "archived": False},
        {"id": "p", "live": False, "state": "DONE", "archived": True, "rolled_over": True},
        {"id": "r", "live": False, "state": "DONE", "archived": False, "rolled_over": True},
    ]
    assert C.idle_builders(rows) == ["w"]
    assert C.live_short(rows) == ["1 live of 6"]
    assert C.finished_open(rows) == ["f"]
    assert C.closed_predecessors(rows) == ["p"]


def test_sessions_cli_exits_one_on_any_violation(tmp_path):
    f = tmp_path / "s.json"
    f.write_text('[{"id": "w", "live": true, "idle_min": 5}]')
    assert C.main(["sessions", str(f), "--target", "1"]) == 0
    assert C.main(["sessions", str(f), "--target", "2"]) == 1


def test_refill_flags_a_short_live_count_a_finished_builder_a_stale_status_file_and_a_bad_reply():
    now = datetime(2026, 12, 15, 23, 50, tzinfo=timezone.utc)
    live = [{"id": f"b{i}", "live": True, "idle_min": 1} for i in range(14)]
    fresh = [("ci.json", now)]
    assert C.refill(live, fresh, now, "LIVE 14/14, dev merge ETA 00:30Z", require_eta=True) == []
    assert C.refill(live[:13], fresh, now) == ["13 live of 14"]
    assert C.refill(live + [{"id": "w", "live": False, "state": "WAITING"}], fresh, now) == ["w"]
    assert C.refill(live, [("ci.json", None), ("mvp.json", datetime(2026, 12, 15, 20, 0, tzinfo=timezone.utc))], now) == ["ci.json missing", "mvp.json stale"]
    assert C.refill(live, fresh, now, "all good") == ["reply lacks LIVE n/14"]
    assert C.refill(live, fresh, now, "LIVE 14/14", require_eta=True) == ["reply lacks ETA"]


def test_refill_cli_exits_one_when_below_fourteen(tmp_path):
    f = tmp_path / "s.json"
    f.write_text('[{"id": "w", "live": true, "idle_min": 5}]')
    assert C.main(["refill", str(f)]) == 1
    assert C.main(["refill", str(f), "--target", "1"]) == 0
