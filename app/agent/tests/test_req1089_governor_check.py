import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_active_sessions_full_slots_and_a_merged_feature_pass():
    s = [{"id": "w1", "last_output": "2026-12-14T22:10Z"}, {"id": "w2", "last_output": "2026-12-14T22:14Z"}]
    assert g.stall_violations(s, 2, "2026-12-14T22:15Z", ["b72171276"], merge_by="2026-12-14T22:45Z") == []


def test_a_silent_session_idle_slots_and_no_feature_on_dev_are_each_flagged():
    s = [{"id": "walke2e3", "last_output": "2026-12-14T22:04Z"}]
    assert g.stall_violations(s, 3, "2026-12-14T22:45Z", [], merge_by="2026-12-14T22:45Z") == [
        "walke2e3: silent over 10 min, terminate and relaunch", "2 idle slots, refill", "no verified feature on dev by 2026-12-14T22:45Z"]
