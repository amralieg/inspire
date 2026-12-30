"""REQ-615: walks run on Databricks serverless (the Mac only builds). The real submit_walk.job_spec must produce a serverless task by default."""
import importlib.util
import pathlib

LIVE = pathlib.Path(__file__).resolve().parents[3] / "scripts" / "live_walk"


def load(path, name):
    spec = importlib.util.spec_from_file_location(name, path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def violations(spec):
    """What makes a default walk not serverless: no environment, or a cluster on the task."""
    task = spec["tasks"][0]
    out = []
    if task.get("environment_key") not in {e["environment_key"] for e in spec.get("environments", [])}:
        out.append("task has no serverless environment")
    if "new_cluster" in task or "existing_cluster_id" in task:
        out.append("task names a cluster")
    if task.get("max_retries") != 0:
        out.append("walk retries")
    return out


def default_spec(mod):
    return mod.job_spec("n", "/Workspace/x", "https://app", "s.mjs", [])


def test_real_default_walk_is_serverless():
    assert violations(default_spec(load(LIVE / "submit_walk.py", "sw_real"))) == []


def test_planted_cluster_default_is_caught(tmp_path):
    # temp copy of the real module with the serverless branch swapped for a cluster
    src = (LIVE / "submit_walk.py").read_text(encoding="utf-8")
    broken = src.replace('task["environment_key"] = "e"', 'task["existing_cluster_id"] = "c1"').replace(
        'spec["environments"] = [{"environment_key": "e", "spec": {"client": "4"}}]', "pass")
    assert broken != src
    p = tmp_path / "submit_walk.py"
    p.write_text(broken, encoding="utf-8")
    assert violations(default_spec(load(p, "sw_broken"))) == ["task has no serverless environment", "task names a cluster"]
