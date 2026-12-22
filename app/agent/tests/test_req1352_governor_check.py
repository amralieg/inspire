import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_every_live_run_checked_with_a_heartbeat_and_a_refill_passes():
    assert g.run_check_violations(["r1", "r2"], ["r2", "r1"], "2026-12-15T21:45Z", "2026-12-15T21:46Z") == []


def test_an_unchecked_run_and_a_missing_heartbeat_or_refill_are_flagged():
    assert g.run_check_violations(["r1", "r2"], ["r1"], None, "") == ["run r2 not checked", "no heartbeat", "no refill"]
