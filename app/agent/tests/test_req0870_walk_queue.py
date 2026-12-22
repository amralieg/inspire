import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import walk_plan  # noqa: E402


def test_each_queued_item_expands_to_one_walk_per_requested_run():
    items = [{"id": "ttfuc", "runs": 1}, {"id": "docs-export404", "runs": 2}]
    assert [w["id"] for w in walk_plan.expand_queue(items)] == ["ttfuc", "docs-export404", "docs-export404"]


def test_run_numbers_count_up_and_a_missing_runs_value_means_one():
    out = walk_plan.expand_queue([{"id": "a", "runs": 2}, {"id": "b"}])
    assert [(w["id"], w["run"]) for w in out] == [("a", 1), ("a", 2), ("b", 1)]
