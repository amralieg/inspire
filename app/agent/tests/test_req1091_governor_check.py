import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_the_named_row_refilled_first_and_every_run_id_watched_passes():
    assert g.go_refill_violations(["walk593b", "x"], "walk593b", ["r1", "r2"], ["r2", "r1"]) == []


def test_a_different_first_refill_and_an_unwatched_run_id_are_flagged():
    out = g.go_refill_violations(["x", "walk593b"], "walk593b", ["r1", "r2"], ["r1"])
    assert out == ["first refill is x, not walk593b", "run r2: not in the relaunched watcher"]
    assert g.go_refill_violations([], "walk593b", [], []) == ["first refill is none, not walk593b"]
