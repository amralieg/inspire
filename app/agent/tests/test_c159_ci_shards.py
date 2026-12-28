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


def test_r73_frontend_shards_stay_under_900s_and_hold_every_file_exactly_once():
    import subprocess
    root = os.path.dirname(os.path.dirname(SCRIPTS))
    paths = runner.select_paths(subprocess.check_output(["git", "ls-files"], cwd=root, text=True).split("\n"), "frontend", "")
    n = runner.suite_shard_count("frontend", paths)
    costs = runner.file_costs("frontend", paths)
    parts = [runner.balanced_shard(paths, k, n, costs) for k in range(1, n + 1)]
    assert n >= 8
    assert sorted(f for part in parts for f in part) == sorted(paths)
    assert all(sum(costs[f] for f in part) <= 900 for part in parts)
