import importlib.util
import os
import sys
import time

SCRIPTS = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "scripts")
if SCRIPTS not in sys.path:
    sys.path.insert(0, SCRIPTS)


def _load(name):
    spec = importlib.util.spec_from_file_location(name, os.path.join(SCRIPTS, name + ".py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


runner = _load("serverless_ci_runner")
ci = _load("serverless_ci")
FILES = ["app/frontend/test/ui/f%03d.test.mjs" % i for i in range(646)]
HOLDS_THE_OUTPUT = "python3 -c 'import time; time.sleep(60)' & echo finished"


def test_646_frontend_files_never_put_more_than_the_shard_cap_in_one_shard():
    n = runner.suite_shard_count("frontend", FILES)
    costs = runner.file_costs("frontend", FILES)
    assert n > 1
    for k in range(1, n + 1):
        assert sum(costs[f] for f in runner.balanced_shard(FILES, k, n, costs)) <= runner.SHARD_CAP_S


def test_every_shard_timeout_is_explicit_and_under_the_suite_default():
    n = runner.suite_shard_count("frontend", FILES)
    costs = runner.file_costs("frontend", FILES)
    est = sum(costs[f] for f in runner.balanced_shard(FILES, 1, n, costs))
    assert runner.TEST_TIMEOUT < runner.shard_timeout(est) <= ci.DEFAULT_TIMEOUT_S


def test_the_gate_runs_the_frontend_suite_in_its_shard_count_and_the_other_suites_as_before():
    jobs = ci.gate_jobs(["py", "backend", "frontend"], 2, {"frontend": 3})
    assert jobs == [("py", "1/2"), ("py", "2/2"), ("backend", "1/1"), ("frontend", "1/3"), ("frontend", "2/3"), ("frontend", "3/3")]
    counts = ci.node_shard_counts(".", "a" * 40, ["frontend", "backend"], lister=lambda r, s: FILES, shower=lambda r, s, p: "")
    assert counts == {"frontend": runner.suite_shard_count("frontend", FILES)} and counts["frontend"] > 1


def test_run_returns_when_the_command_ends_even_if_a_child_keeps_the_output_open():
    start = time.time()
    code, out = runner.run(["sh", "-c", HOLDS_THE_OUTPUT], ".")
    assert code == 0 and "finished" in out and time.time() - start < 20


def test_an_unreadable_commit_leaves_every_suite_one_shard():
    assert ci.node_shard_counts(".", "a" * 40, ["frontend"], lister=lambda r, s: None, shower=lambda r, s, p: "") == {}


def test_c174_files_that_assert_on_elapsed_time_run_alone_not_beside_two_other_browser_files(tmp_path):
    ui = tmp_path / "app/frontend/test/ui"
    ui.mkdir(parents=True)
    (ui / "slow.ui.test.mjs").write_text("assert.ok(out.ms < BUDGET_MS, `took ${out.ms} ms`);\n")
    (ui / "again.ui.test.mjs").write_text("import './slow.ui.test.mjs';\n")
    (ui / "plain.ui.test.mjs").write_text("assert.equal(a, b);\n")
    names = ["app/frontend/test/ui/%s.ui.test.mjs" % n for n in ("slow", "again", "plain")]
    assert runner.timed_files(str(tmp_path), names) == names[:2]
    repo = os.path.dirname(os.path.dirname(SCRIPTS))
    real = ["app/frontend/test/ui/w86Pdf600.ui.test.mjs", "app/frontend/test/ui/req1257Pdf600.ui.test.mjs", "app/frontend/test/ui/access.ui.test.mjs"]
    assert runner.timed_files(repo, real) == real[:2]
    bar = ["app/frontend/test/ui/fx94BuildBareRoute.ui.test.mjs", "app/frontend/test/ui/access.ui.test.mjs"]
    assert runner.timed_files(repo, bar) == bar[:1]


def test_r73_frontend_shards_stay_under_the_suite_cap_and_hold_every_file_exactly_once():
    import subprocess
    root = os.path.dirname(os.path.dirname(SCRIPTS))
    paths = runner.select_paths(subprocess.check_output(["git", "ls-files"], cwd=root, text=True).split("\n"), "frontend", "")
    n = runner.suite_shard_count("frontend", paths)
    costs = runner.file_costs("frontend", paths)
    parts = [runner.balanced_shard(paths, k, n, costs) for k in range(1, n + 1)]
    assert n >= 8
    assert sorted(f for part in parts for f in part) == sorted(paths)
    assert all(sum(costs[f] for f in part) <= runner.SUITE_SHARD_CAP_S["frontend"] for part in parts)


def test_r73c_each_tick_credits_the_live_files_their_share_of_the_wall_clock(tmp_path):
    root = str(tmp_path)
    cwd = os.path.join(root, "app", "frontend")
    shares = runner.credit_live({}, ["test/ui/a.test.mjs", "test/ui/b.test.mjs"], cwd, root, 20)
    shares = runner.credit_live(shares, ["test/ui/a.test.mjs"], cwd, root, 20)
    assert shares == {"app/frontend/test/ui/a.test.mjs": 30.0, "app/frontend/test/ui/b.test.mjs": 10.0}
    out = tmp_path / "d.json"
    runner.write_shares(str(out), shares, list(shares) + ["app/frontend/test/ui/c.test.mjs"])
    import json
    assert json.loads(out.read_text()) == {"app/frontend/test/ui/a.test.mjs": 30.0, "app/frontend/test/ui/b.test.mjs": 10.0, "app/frontend/test/ui/c.test.mjs": 1.0}


def test_r73c_the_submitter_times_the_same_files_the_runner_picks_when_durations_are_recorded():
    durations = {f: (300.0 if f.endswith(("000.test.mjs", "001.test.mjs", "002.test.mjs")) else 2.0) for f in FILES}
    n = runner.suite_shard_count("frontend", FILES, durations)
    picked = [runner.shard_plan("frontend", FILES, k, n, durations) for k in range(1, n + 1)]
    assert sorted(f for mine, _ in picked for f in mine) == sorted(FILES)
    assert all(est == sum(durations[f] for f in mine) <= runner.SUITE_SHARD_CAP_S["frontend"] for mine, est in picked)
    shown = {"app/scripts/ci_durations.json": __import__("json").dumps(durations).encode()}
    assert ci.repo_durations(".", "x", lambda repo, sha, path: shown.get(path)) == durations


MEASURED_FRONTEND_SETUP_S = 137


def test_r73d_a_600s_frontend_shard_gets_a_timeout_that_covers_the_measured_setup_and_no_more_than_a_hang_needs():
    assert runner.shard_timeout(600, "frontend") >= MEASURED_FRONTEND_SETUP_S + 2 * 600
    assert runner.shard_timeout(600, "frontend") == runner.SUITE_SETUP_S["frontend"] + 2 * 600 <= 2 * 600 + 2 * MEASURED_FRONTEND_SETUP_S
    assert runner.shard_timeout(600) == 2 * 600


def test_r73d_a_failed_serverless_shard_is_not_rerun_by_the_platform_into_a_timeout():
    p = ci.check_payload(ci.build_payload("a" * 40, "frontend", "5/23", "", "/nb", "/snap", 1350))
    assert p["tasks"][0]["max_retries"] == 0 and p["tasks"][0]["disable_auto_optimization"] is True
    del p["tasks"][0]["disable_auto_optimization"]
    import pytest
    with pytest.raises(ValueError, match="disable_auto_optimization"):
        ci.check_payload(p)


def test_r73d_a_timed_out_shard_names_the_files_still_running():
    class Api:
        def get(self, path):
            if "get-output" in path:
                return {}
            return {"tasks": [{"run_id": 7, "state": {"result_state": "TIMEDOUT"}, "notebook_task": {"base_parameters": {
                "snapshot": "/Workspace/u/inspire_ci/snap/%s/repo.tgz" % ("b" * 40), "sha": "b" * 40, "suite": "frontend", "shard": "5/23"}}}]}

        def read(self, path):
            assert path == "/Workspace/u/inspire_ci/progress/%s_frontend_5-23.log" % ("b" * 10)
            return "2026-12-28T13:18:14Z LIVE test/ui/showcase.ui.test.mjs\nok 1\n"

    assert ci.verdict(ci.run_report(Api(), 1)) == "HUNG at the job timeout: test/ui/showcase.ui.test.mjs"


def test_r73d_the_recorded_costs_put_every_file_in_one_shard_whose_timeout_covers_setup_and_twice_its_cost():
    import subprocess
    root = os.path.dirname(os.path.dirname(SCRIPTS))
    paths = runner.select_paths(subprocess.check_output(["git", "ls-files"], cwd=root, text=True).split("\n"), "frontend", "")
    durations = runner.load_durations(root)
    assert set(paths) <= set(durations)
    n = runner.suite_shard_count("frontend", paths, durations)
    picked = [runner.shard_plan("frontend", paths, k, n, durations) for k in range(1, n + 1)]
    assert sorted(f for mine, _ in picked for f in mine) == sorted(paths)
    assert all(est <= runner.SUITE_SHARD_CAP_S["frontend"] or len(mine) == 1 for mine, est in picked)
    assert all(runner.shard_timeout(est, "frontend") >= MEASURED_FRONTEND_SETUP_S + 2 * est for _, est in picked)


def test_cired_a_new_test_file_without_a_recorded_cost_keeps_the_gate_green_and_runs_in_a_shard_its_timeout_covers(tmp_path):
    import json
    test_dir = tmp_path / "app" / "frontend" / "test" / "ui"
    test_dir.mkdir(parents=True)
    recorded = {"app/frontend/test/ui/f%03d.test.mjs" % i: 40.0 for i in range(30)}
    for f in list(recorded) + ["app/frontend/test/ui/zzNew.test.mjs"]:
        (tmp_path / f).write_text("")
    (tmp_path / "app" / "scripts").mkdir()
    (tmp_path / runner.DURATIONS_PATH).write_text(json.dumps(recorded))
    paths = runner.collect(str(tmp_path), "frontend")
    durations = runner.load_durations(str(tmp_path))
    assert "app/frontend/test/ui/zzNew.test.mjs" in paths
    assert set(paths) <= set(durations)
    cap = runner.SUITE_SHARD_CAP_S["frontend"]
    assert durations["app/frontend/test/ui/zzNew.test.mjs"] == cap
    assert {k: durations[k] for k in recorded} == recorded
    n = runner.suite_shard_count("frontend", paths, durations)
    picked = [runner.shard_plan("frontend", paths, k, n, durations) for k in range(1, n + 1)]
    assert sorted(f for mine, _ in picked for f in mine) == sorted(paths)
    assert all(est <= cap for _, est in picked)
    assert [mine for mine, _ in picked if "app/frontend/test/ui/zzNew.test.mjs" in mine] == [["app/frontend/test/ui/zzNew.test.mjs"]]
    assert all(runner.shard_timeout(est, "frontend") >= MEASURED_FRONTEND_SETUP_S + 2 * est for _, est in picked)
    submitted = [runner.shard_plan("frontend", paths, k, runner.suite_shard_count("frontend", paths, recorded), recorded) for k in range(1, n + 1)]
    assert runner.suite_shard_count("frontend", paths, recorded) == n and submitted == picked
    assert runner.load_durations(str(tmp_path / "none")) == {}


def test_c189_a_file_asserting_on_a_performance_now_difference_runs_alone(tmp_path):
    ui = tmp_path / "app/frontend/test"
    ui.mkdir(parents=True)
    (ui / "took.test.mjs").write_text("const t = performance.now();\nconst took = performance.now() - t;\nassert.ok(took < 150, `took ${took} ms`);\n")
    (ui / "logs.test.mjs").write_text("const took = performance.now() - t;\nconsole.log(took);\nassert.ok(n < 150);\n")
    names = ["app/frontend/test/%s.test.mjs" % n for n in ("took", "logs")]
    assert runner.timed_files(str(tmp_path), names) == names[:1]
    repo = os.path.dirname(os.path.dirname(SCRIPTS))
    assert runner.timed_files(repo, ["app/frontend/test/c66Wave812Labels.test.mjs"]) == ["app/frontend/test/c66Wave812Labels.test.mjs"]


def test_c189_browser_files_at_once_never_exceed_the_cgroup_cpu_quota(tmp_path):
    q = tmp_path / "cpu.max"
    q.write_text("200000 100000\n")
    assert runner.cpu_quota(str(q)) == min(2, len(os.sched_getaffinity(0)))
    q.write_text("max 100000\n")
    assert runner.cpu_quota(str(q)) == len(os.sched_getaffinity(0))
    assert runner.cpu_quota(str(tmp_path / "missing")) == len(os.sched_getaffinity(0))
    for suite in ("frontend", "shell"):
        cmd = runner.NODE_CMD[suite][2]
        assert [a for a in runner.browser_cmd(cmd, 2) if a.startswith("--test-concurrency=")] == ["--test-concurrency=2"]
        assert [a for a in runner.browser_cmd(cmd, 1) if a.startswith("--test-concurrency=")] == ["--test-concurrency=1"]
        assert [a for a in runner.browser_cmd(cmd, 64) if a.startswith("--test-concurrency=")] == ["--test-concurrency=%d" % runner.BROWSER_FILE_CONCURRENCY]
        assert len(runner.browser_cmd(cmd, 2)) == len(cmd)
    src = open(runner.__file__).read()
    assert "cmd = browser_cmd(cmd, cpus)" in src
