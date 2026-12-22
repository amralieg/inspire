import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import stallcheck  # noqa: E402


def test_silent_running_builder_flagged_and_active_or_handed_over_kept():
    bs = [{"name": "a", "idle_min": 45, "state": "RUNNING"}, {"name": "b", "idle_min": 45, "state": "RUNNING", "handover": True},
          {"name": "c", "idle_min": 5, "state": "RUNNING"}]
    assert stallcheck.stalled(bs) == ["a: no edit for 45 min, no handover"]
