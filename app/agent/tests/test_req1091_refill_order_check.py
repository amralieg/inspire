import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import refill_order_check  # noqa: E402


def test_wrong_first_refill_or_missing_run_id_flagged_and_correct_kept():
    d = {"first": "w", "refills": ["w", "x"], "run_ids": ["1", "2"], "watcher_runs": ["1", "2"]}
    assert refill_order_check.refill_problems(d) == []
    assert refill_order_check.refill_problems(dict(d, refills=["x", "w"], watcher_runs=["1"])) == ["w was not refilled first", "watcher lacks run id 2"]
