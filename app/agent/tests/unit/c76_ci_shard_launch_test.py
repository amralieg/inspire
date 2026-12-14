"""REQ-1081: serverless CI launch shards across all four profiles, walks never on my-uae, INTERNAL_ERROR is classified correctly."""
import importlib.util
import pathlib

APP = pathlib.Path(__file__).resolve().parents[3]
_spec = importlib.util.spec_from_file_location("ci_shard_launch", APP / "scripts" / "ci_shard_launch.py")
sl = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(sl)


def test_pytest_shards_round_robin_over_all_four_profiles():
    plan = sl.assign([f"python_{i}of16" for i in range(16)], "pytest")
    assert sorted(plan) == ["my-adp", "my-aws", "my-gcp", "my-uae"]
    assert all(len(v) == 4 for v in plan.values())
    assert plan["my-uae"][:2] == ["python_0of16", "python_4of16"]


def test_walks_never_on_uae():
    plan = sl.assign([f"walk_{i}of9" for i in range(9)], "walk")
    assert "my-uae" not in plan and sorted(plan) == ["my-adp", "my-aws", "my-gcp"]
    assert sum(len(v) for v in plan.values()) == 9


def test_walk_with_only_uae_is_an_error():
    try:
        sl.assign(["w"], "walk", ["my-uae"])
    except ValueError:
        return
    raise AssertionError("walk on my-uae only must raise")


def test_internal_error_failed_is_a_red_task_not_infra():
    s = {"life_cycle_state": "INTERNAL_ERROR", "result_state": "FAILED",
         "state_message": "Task python_7of16 failed with message: Workload failed, see run output for details."}
    assert sl.classify(s) == "test_red"
    assert sl.classify({"result_state": "TIMEDOUT", "state_message": "Task pytest_suite failed with message: Run timed out."}) == "timeout"
    assert sl.classify({"life_cycle_state": "INTERNAL_ERROR", "result_state": "FAILED", "state_message": "Cluster terminated"}) == "infra"


def test_spec_retries_at_task_level_only_and_never_on_timeout():
    spec = sl.job_spec("n", ["a", "b"], "/f.py")
    assert "max_retries" not in spec
    assert all(t["max_retries"] == 1 and t["retry_on_timeout"] is False for t in spec["tasks"])


def test_deploy_script_passes_a_tag_to_release_build_and_it_resolves():
    """dev: deploy-inspire-full.sh called `release.py build` with no --tag, which argparse rejects (exit 2)."""
    import re, subprocess
    script = (APP / "scripts" / "deploy-inspire-full.sh").read_text()
    build = [l for l in script.splitlines() if "release.py" in l and " build " in l]
    assert build and all("--tag" in l for l in build)
    lookup = re.search(r"INSPIRE_TAG=.*", script).group(0)
    assert "__AGENT_VERSION__" in lookup
    src = (APP / "agent" / "agent" / "inspire_lib.py").read_text()
    assert re.search(r'^__AGENT_VERSION__ = "v[0-9]\.[0-9]\.[0-9]"$', src, re.M)
    r = subprocess.run(["bash", "-n", str(APP / "scripts" / "deploy-inspire-full.sh")], capture_output=True, text=True)
    assert r.returncode == 0, r.stderr


def test_serverless_task_runner_never_sys_exits_zero():
    """A bare sys.exit(0) inside a serverless spark_python_task raises SystemExit in IPython and the run ends INTERNAL_ERROR FAILED (my-gcp run 960067345355709, 6 tests passed)."""
    src = (APP / "scripts" / "ci_pytest_task.py").read_text()
    assert "if rc:" in src and "sys.exit(subprocess" not in src
