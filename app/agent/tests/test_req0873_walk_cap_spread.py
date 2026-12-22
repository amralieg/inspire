import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import walk_plan  # noqa: E402


def _walks(n):
    return [{"id": "w%d" % i, "run": 1} for i in range(n)]


def test_at_most_six_walks_are_planned_and_the_rest_are_deferred():
    plan, deferred = walk_plan.plan_walks(_walks(9), ["a", "b", "c"])
    assert len(plan) == 6 and len(deferred) == 3


def test_walks_spread_evenly_across_the_workspaces():
    plan, _ = walk_plan.plan_walks(_walks(6), ["a", "b", "c"])
    counts = {w: sum(1 for p in plan if p["workspace"] == w) for w in "abc"}
    assert counts == {"a": 2, "b": 2, "c": 2}


def test_fewer_walks_than_the_cap_are_all_planned():
    plan, deferred = walk_plan.plan_walks(_walks(2), ["a", "b", "c"])
    assert len(plan) == 2 and deferred == []
