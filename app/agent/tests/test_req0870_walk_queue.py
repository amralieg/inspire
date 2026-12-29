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


def test_the_req0870_walk_runs_the_provisional_cards_step_with_a_script_that_exists():
    root = pathlib.Path(__file__).resolve().parents[2]
    plan = (root / "walks" / "c157_wp_adp" / "walk_adp.sh").read_text()
    line = next(l for l in plan.splitlines() if l.strip().startswith("REQ-0870)"))
    assert "walk0870cards.mjs" in line
    assert (root / "scripts" / "live_walk" / "walk0870cards.mjs").is_file()
