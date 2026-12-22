import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_a_sweep_near_the_tick_doing_both_jobs_passes():
    assert g.sweep_due_violations(["2026-12-15T21:45Z"], [{"at": "2026-12-15T21:46Z", "heartbeat": True, "refill": True}]) == []


def test_a_tick_with_no_sweep_or_a_sweep_missing_a_job_is_flagged():
    sweeps = [{"at": "2026-12-15T21:46Z", "heartbeat": True}]
    assert g.sweep_due_violations(["2026-12-15T21:45Z", "2026-12-15T22:45Z"], sweeps) == [
        "2026-12-15T21:45Z: sweep lacks the heartbeat or the refill", "2026-12-15T22:45Z: no sweep within 5 min"]
