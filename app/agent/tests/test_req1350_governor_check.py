import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_a_just_finished_builder_inside_the_grace_window_passes():
    b = [{"id": "a", "state": "DONE", "finished_at": "2026-12-15T21:40Z"}]
    assert g.finished_open_violations(b, 10, "2026-12-15T21:45Z") == []


def test_a_finished_builder_left_open_past_the_grace_window_is_flagged():
    b = [{"id": "a", "state": "DONE", "finished_at": "2026-12-15T21:00Z"}, {"id": "b", "state": "DONE", "closed": True}]
    assert g.finished_open_violations(b, 10, "2026-12-15T21:45Z") == ["a: finished 45 min ago and still open"]
