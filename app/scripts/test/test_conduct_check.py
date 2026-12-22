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
