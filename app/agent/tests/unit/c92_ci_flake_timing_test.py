"""C92-CI-FLAKE-TIMING: the serverless CI submit caps how many shards run at once.

All 105 shards submitted at once ran 1.5x to 3.4x slower than alone, so wall-clock tests went red on random shards.
"""
import importlib.util
import pathlib

SCRIPT = pathlib.Path(__file__).resolve().parents[3] / "scripts" / "ci" / "submit_ci.py"


def load():
    spec = importlib.util.spec_from_file_location("submit_ci", SCRIPT)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def running_at_once(tasks):
    """Simulate the job: every shard takes one tick; a shard starts once its dependency ended. Return the peak running."""
    end = {}
    for t in tasks:
        dep = t.get("depends_on")
        start = end[dep[0]["task_key"]] if dep else 0
        end[t["task_key"]] = start + 1
    return max(sum(1 for t in tasks if end[t["task_key"]] - 1 == tick) for tick in range(max(end.values())))


def test_no_more_shards_than_the_cap_run_at_once_and_every_shard_still_runs():
    m = load()
    tasks = m.plan_tasks("abc", "/Workspace/x/results/r", "/Workspace/x/results/r/ci", 24)
    keys = [t["task_key"] for t in tasks]
    assert len(keys) == len(set(keys)) == 105
    assert {"frontend_64of64", "python_16of16", "checks_1of1", "frontslow_1of1", "installer_1of1"} <= set(keys)
    assert running_at_once(tasks) == m.peak_parallel(tasks) == 24


def test_a_red_shard_never_skips_the_shards_chained_behind_it():
    tasks = load().plan_tasks("abc", "/Workspace/b", "/Workspace/b/ci", 24)
    chained = [t for t in tasks if t.get("depends_on")]
    assert chained and all(t["run_if"] == "ALL_DONE" for t in chained)


def test_nothing_waits_behind_the_long_slow_file_shard():
    m = load()
    tasks = m.plan_tasks("abc", "/Workspace/b", "/Workspace/b/ci", 24)
    slow = [t["task_key"] for t in tasks if t["task_key"].startswith(m.LONG_POLE)]
    assert slow and not any(d["task_key"] in slow for t in tasks for d in t.get("depends_on", []))
    # the other 104 shards share 23 lanes evenly: no lane holds more than one shard over another
    depth = {}
    for t in tasks:
        dep = t.get("depends_on")
        depth[t["task_key"]] = depth[dep[0]["task_key"]] + 1 if dep else 1
    assert max(depth.values()) == 5


def test_no_hidden_retry_masks_a_red_shard():
    tasks = load().plan_tasks("abc", "/Workspace/b", "/Workspace/b/ci", 24)
    assert all(t["max_retries"] == 0 for t in tasks)


def test_an_uncapped_plan_is_what_made_every_shard_start_together():
    # must-fail case: a cap as wide as the run puts all 105 shards in flight at once, the setting that flaked.
    m = load()
    tasks = m.plan_tasks("abc", "/Workspace/b", "/Workspace/b/ci", 105)
    assert running_at_once(tasks) == 105 > 24
