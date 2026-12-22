import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import work_scope  # noqa: E402


def test_work_needs_current_not_held_ok_and_non_ok_listed_and_snooze_wakes():
    rows = [{"id": "a", "current": True, "data_quality_flag": "ok"}, {"id": "b", "current": True, "held_back": True, "data_quality_flag": "ok"},
            {"id": "c", "current": True, "data_quality_flag": "bad"}, {"id": "d", "data_quality_flag": "ok"}]
    assert work_scope.scope_of(rows) == {"work": ["a"], "could_not_be_checked": ["c"]}
    assert work_scope.wake_now({"id": "a", "snoozed_until": "x"})["snoozed_until"] is None
