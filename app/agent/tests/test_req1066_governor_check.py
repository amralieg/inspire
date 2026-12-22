import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_each_sweep_scheduling_the_next_wake_passes():
    assert g.sweep_chain_violations([{"at": "2026-12-14T19:50Z", "next_wake": "2026-12-14T20:00Z"}, {"at": "2026-12-14T20:00Z", "next_wake": "2026-12-14T20:10Z"}]) == []


def test_a_sweep_that_schedules_no_next_wake_is_flagged_as_a_pause():
    out = g.sweep_chain_violations([{"at": "2026-12-14T19:50Z"}, {"at": "2026-12-14T20:00Z", "next_wake": "2026-12-14T20:10Z"}])
    assert out == ["2026-12-14T19:50Z: sweep ends with no next wake scheduled (a pause)"]
    assert g.sweep_chain_violations([{"at": "2026-12-14T20:00Z"}]) == ["2026-12-14T20:00Z: last sweep has no next wake scheduled"]
