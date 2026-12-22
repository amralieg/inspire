import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_a_batch_of_three_through_one_haiku_scout_call_passes_and_small_batches_are_free():
    ok = {"id": "b1", "size": 4, "via": "scout", "model": "haiku", "calls": 1}
    assert g.lookup_violations([ok, {"id": "b2", "size": 2, "via": "inline", "model": "opus", "calls": 2}]) == []


def test_a_batch_of_three_inline_on_opus_or_split_over_several_calls_is_flagged():
    bad = [{"id": "b1", "size": 3, "via": "inline", "model": "opus", "calls": 3}, {"id": "b2", "size": 5, "via": "scout", "model": "haiku", "calls": 2}]
    assert [p.split(":")[0] for p in g.lookup_violations(bad)] == ["b1", "b2"]
