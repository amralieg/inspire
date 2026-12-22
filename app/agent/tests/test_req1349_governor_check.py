import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_closed_finished_builders_and_a_full_refill_pass():
    bs = [{"id": "a", "state": "DONE", "closed": True}] + [{"id": "b%d" % i, "state": "RUNNING"} for i in range(12)]
    assert g.close_then_dispatch_violations(bs, 2) == []


def test_an_unclosed_finished_builder_and_a_short_refill_are_flagged():
    bs = [{"id": "a", "state": "DONE"}] + [{"id": "b%d" % i, "state": "RUNNING"} for i in range(10)]
    assert g.close_then_dispatch_violations(bs, 1) == ["a: finished builder not closed", "10 live + 1 dispatched, want 14"]
