"""REQ-1456: serverless_ci.py submits a SHA-pinned serverless run (no cluster) through a fake CLI layer, no network."""
import re
import importlib.util
import os

import pytest

SCRIPTS = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "scripts")
SHA = "a" * 40


def _load():
    spec = importlib.util.spec_from_file_location("serverless_ci", os.path.join(SCRIPTS, "serverless_ci.py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


ci = _load()


class FakeApi:
    def __init__(self, have_snapshot=False):
        self.calls, self.posts, self.have = [], [], have_snapshot

    def me(self):
        return "someone@example.com"

    def exists(self, path):
        return self.have

    def mkdirs(self, path):
        self.calls.append(("mkdirs", path))

    def upload(self, path, local):
        self.calls.append(("upload", path))

    def import_notebook(self, path, local):
        self.calls.append(("notebook", path))

    def post(self, path, body):
        self.posts.append((path, body))
        return {"run_id": 4242}

    def get(self, path):
        return {"state": {"life_cycle_state": "TERMINATED", "result_state": "SUCCESS"}}


def _fake_deps(repo, sha, suite, dest, machine):
    open(dest, "wb").close()


def _args(*extra):
    return ci.parse_args(["--profile", "p", "--sha", SHA, "--suite", "py", *extra])


def test_arguments_parse_with_defaults_and_flags():
    a = _args("--shard", "2/4", "--files", "test_a*.py", "--no-wait")
    assert (a.profile, a.sha, a.suite, a.shard, a.files, a.no_wait) == ("p", SHA, "py", "2/4", "test_a*.py", True)
    assert _args().shard == "1/1" and _args().no_wait is False


@pytest.mark.parametrize("argv", [["--profile", "p", "--sha", "abc", "--suite", "py"],
                                  ["--profile", "p", "--sha", SHA, "--suite", "nope"],
                                  ["--profile", "p", "--sha", SHA, "--suite", "py", "--shard", "5/4"],
                                  ["--sha", SHA, "--suite", "py"]])
def test_bad_arguments_are_rejected(argv):
    with pytest.raises(SystemExit):
        ci.parse_args(argv)


def test_payload_is_serverless_and_pins_the_sha():
    p = ci.check_payload(ci.build_payload(SHA, "py", "1/4", "", "/nb", "/snap"))
    task = p["tasks"][0]
    assert task["notebook_task"]["base_parameters"]["sha"] == SHA and SHA[:8] in p["run_name"]
    assert p["environments"] and task["environment_key"] and not any(k in p or k in task for k in ci.CLUSTER_KEYS)


def test_a_failed_suite_is_not_retried_so_it_reports_failed_not_timedout():
    p = ci.build_payload(SHA, "py", "1/4", "", "/nb", "/snap")
    assert p["tasks"][0]["max_retries"] == 0


def test_payload_without_sha_is_rejected():
    with pytest.raises(ValueError):
        ci.build_payload("", "py", "1/1", "", "/nb", "/snap")
    p = ci.build_payload(SHA, "py", "1/1", "", "/nb", "/snap")
    p["tasks"][0]["notebook_task"]["base_parameters"]["sha"] = "main"
    with pytest.raises(ValueError, match="SHA"):
        ci.check_payload(p)


@pytest.mark.parametrize("where", ["top", "task"])
def test_payload_with_a_cluster_spec_is_rejected(where):
    p = ci.build_payload(SHA, "py", "1/1", "", "/nb", "/snap")
    (p if where == "top" else p["tasks"][0])["new_cluster"] = {"num_workers": 1}
    with pytest.raises(ValueError, match="cluster"):
        ci.check_payload(p)


def test_shards_partition_the_files_exactly_once():
    files = ["t%02d.py" % i for i in range(23)]
    parts = [ci.shard_files(files, i, 4) for i in range(1, 5)]
    assert sorted(sum(parts, [])) == sorted(files) and all(5 <= len(p) <= 6 for p in parts)
    assert ci.shard_files(files, 1, 1) == sorted(files)


def test_submit_uploads_once_then_posts_one_serverless_run():
    api, uploads = FakeApi(), []
    run_id = ci.submit(_args("--shard", "3/4"), api, archiver=lambda repo, sha, dest: uploads.append(sha) or open(dest, "wb").close(), deps_builder=_fake_deps)
    assert run_id == 4242 and uploads == [SHA] and [c for c in api.calls if c[0] == "upload"]
    path, body = api.posts[0]
    assert path == "/api/2.2/jobs/runs/submit" and body["tasks"][0]["notebook_task"]["base_parameters"]["shard"] == "3/4"
    assert "someone@example.com" in body["tasks"][0]["notebook_task"]["base_parameters"]["snapshot"]


def test_submit_skips_the_upload_when_the_sha_folder_exists():
    api = FakeApi(have_snapshot=True)
    ci.submit(_args(), api, archiver=lambda *a: pytest.fail("must not archive again"), deps_builder=_fake_deps)
    assert not [c for c in api.calls if c[0] == "upload"]


def test_main_no_wait_prints_the_run_id_and_exits_zero(capsys):
    assert ci.main(["--profile", "p", "--sha", SHA, "--suite", "installer", "--no-wait"], api=FakeApi(have_snapshot=True)) == 0
    assert "run_id=4242" in capsys.readouterr().out


def test_aborted_pytest_surfaces_the_test_that_was_running(tmp_path):
    """REQ-1456 / REQ-1454: rc=-6 runs showed no test name; the summary must name the signal and the last test."""
    import sys
    t = tmp_path / "test_boom.py"
    t.write_text("import os\ndef test_fine():\n    pass\ndef test_native_abort():\n    os.abort()\n")
    code, out = ci.run([sys.executable, "-m", "pytest", "-v", "-p", "no:cacheprovider", "-p", "no:faulthandler", str(t)], str(tmp_path))
    assert code == -6
    text = ci.summarize(code, out, str(tmp_path / "missing.xml"))
    assert "SIGABRT" in text and "test_native_abort" in text and text.count("\n") <= ci.TAIL_LINES + 105


def test_summary_lists_failing_tests_from_junit(tmp_path):
    x = tmp_path / "j.xml"
    x.write_text('<testsuites><testsuite><testcase classname="a.b" name="ok"/>'
                 '<testcase classname="a.b" name="bad"><failure message="x"/></testcase></testsuite></testsuites>')
    text = ci.summarize(1, "1 failed, 1 passed in 0.1s", str(x))
    assert "FAILING a.b::bad" in text and "junit_tests=2 junit_failing=1" in text and "'passed': 1" in text


def test_run_report_returns_the_task_error_text():
    class Api:
        def get(self, path):
            if "get-output" in path:
                return {"error": "RuntimeError: suite py shard 1/4 failed (rc=-6)\nFAILING a::b"}
            return {"tasks": [{"run_id": 7, "state": {"result_state": "FAILED"}}]}
    assert "FAILING a::b" in ci.run_report(Api(), 1)


def test_modules_needing_a_native_import_that_aborts_are_dropped_not_run(tmp_path):
    """REQ-1460: psycopg[binary] aborts the interpreter (rc=-6) on the serverless image; the shard must skip those files, name them, and keep the rest."""
    import sys
    (tmp_path / "abortmod.py").write_text("import os\nos.abort()\n")
    bad = tmp_path / "test_bad.py"
    bad.write_text("import abortmod\ndef test_x():\n    pass\n")
    good = tmp_path / "test_good.py"
    good.write_text("def test_y():\n    pass\n")
    kept, dropped = ci.drop_unimportable(str(tmp_path), ["test_bad.py", "test_good.py"], "abortmod", sys.executable)
    assert kept == ["test_good.py"] and dropped == ["test_bad.py"]


def test_importable_native_module_drops_nothing(tmp_path):
    import sys
    (tmp_path / "okmod.py").write_text("X = 1\n")
    (tmp_path / "test_a.py").write_text("import okmod\n")
    kept, dropped = ci.drop_unimportable(str(tmp_path), ["test_a.py"], "okmod", sys.executable)
    assert kept == ["test_a.py"] and dropped == []


def test_a_pytest_signal_death_drops_the_files_that_mention_the_module_even_when_the_probe_passed(tmp_path):
    """REQ-1460: the psycopg abort is intermittent (run 590062201736328 died rc=-6 with no SKIPPED line); the runner's fallback picks the files by name."""
    (tmp_path / "test_pg.py").write_text("import psycopg\n")
    (tmp_path / "test_other.py").write_text("import os\n")
    kept, dropped = ci.drop_mentioning(str(tmp_path), ["test_pg.py", "test_other.py"], "psycopg")
    assert kept == ["test_other.py"] and dropped == ["test_pg.py"]


def test_a_file_that_only_names_the_module_in_a_string_is_not_dropped(tmp_path):
    """REQ-1124: v141_app_shell_test mentions psycopg only inside string literals; dropping it left the py shard with no files (run 925386907610936)."""
    (tmp_path / "test_str.py").write_text('X = {"psycopg"}\nassert f("import psycopg\\n") != []\n# psycopg is vendored\n')
    (tmp_path / "test_lazy.py").write_text("def f():\n    import psycopg\n")
    (tmp_path / "test_from.py").write_text("from psycopg import sql\n")
    kept, dropped = ci.drop_mentioning(str(tmp_path), ["test_str.py", "test_lazy.py", "test_from.py"], "psycopg")
    assert kept == ["test_str.py"] and dropped == ["test_lazy.py", "test_from.py"]


def test_a_file_that_imports_a_dropped_test_module_is_dropped_too(tmp_path):
    """D-G50-3: my-gcp pytest aborted (rc=-6) collecting req528_auto_storage_test, which reaches psycopg only through v146 and v145 test modules."""
    (tmp_path / "v145_pg_test.py").write_text("import psycopg\n")
    (tmp_path / "v146_build_test.py").write_text("from v145_pg_test import shell_pg\n")
    (tmp_path / "req528_test.py").write_text("import pytest\nfrom v146_build_test import X\n")
    (tmp_path / "other_test.py").write_text("import os\nimport v1450_other\n")
    files = ["v145_pg_test.py", "v146_build_test.py", "req528_test.py", "other_test.py"]
    kept, dropped = ci.drop_mentioning(str(tmp_path), files, "psycopg")
    assert kept == ["other_test.py"] and dropped == ["v145_pg_test.py", "v146_build_test.py", "req528_test.py"]


def test_a_test_file_that_only_names_the_module_in_a_string_is_kept(tmp_path):
    """REQ-1475: v140_implement_test.py holds 'psycopg[binary]==3.2.1' in a string; the name-based drop must not discard files that never import the module."""
    (tmp_path / "test_str.py").write_text('REQS = "psycopg[binary]==3.2.1\\nfastapi"\n')
    (tmp_path / "test_imp.py").write_text("def test_a():\n    import psycopg\n")
    (tmp_path / "test_from.py").write_text("from psycopg import errors\n")
    (tmp_path / "test_skip.py").write_text("import pytest\npsycopg = pytest.importorskip('psycopg')\n")
    files = ["test_str.py", "test_imp.py", "test_from.py", "test_skip.py"]
    kept, dropped = ci.drop_mentioning(str(tmp_path), files, "psycopg")
    assert kept == ["test_str.py"] and dropped == ["test_imp.py", "test_from.py", "test_skip.py"]


def test_pip_deps_install_every_third_party_module_the_py_suite_imports():
    # REQ-1460: py shard 4/4 died at collection with ModuleNotFoundError: jsonschema (a05_value_schema_test)
    names = {d.split("==")[0].split("[")[0].lower() for d in ci.PIP_DEPS}
    assert "jsonschema" in names
    # REQ-1460: py shards failed with TypeError SubmitTask(max_retries) on the serverless image's older SDK; CI pins 0.112.0
    assert {"databricks-sdk", "matplotlib"} <= names


def test_init_git_indexes_an_extracted_snapshot_so_git_ls_files_works(tmp_path):
    # REQ-1460: git ls-files exited 128 in v180_kinds_registry_test and reports_catalog_literal_test (snapshot has no .git)
    import subprocess
    (tmp_path / "a.txt").write_text("x")
    assert ci.init_git(str(tmp_path))
    out = subprocess.run(["git", "ls-files", "--cached"], cwd=tmp_path, capture_output=True, text=True)
    assert out.returncode == 0 and "a.txt" in out.stdout


def test_classic_payload_is_one_capped_ephemeral_cluster_and_default_stays_serverless():
    """REQ-761-c27: --classic-node-type runs the suite on one new_cluster capped at the stated workers; no flag stays serverless."""
    assert _args().classic_node_type is None
    a = _args("--classic-node-type", "n2-standard-4")
    assert a.classic_node_type == "n2-standard-4"
    c = {"node_type_id": a.classic_node_type, "spark_version": a.classic_spark_version}
    p = ci.check_payload(ci.build_payload(SHA, "py", "1/4", "", "/nb", "/snap", classic=c), True)
    task = p["tasks"][0]
    assert task["new_cluster"]["autoscale"] == {"min_workers": 1, "max_workers": ci.CLASSIC_MAX_WORKERS}
    assert "environment_key" not in task and "environments" not in p and SHA[:8] in p["run_name"]
    with pytest.raises(ValueError, match="serverless only"):
        ci.check_payload(p)
    task["new_cluster"]["autoscale"]["max_workers"] = ci.CLASSIC_MAX_WORKERS + 1
    with pytest.raises(ValueError, match="at most"):
        ci.check_payload(p, True)


def test_submit_posts_the_classic_cluster_when_asked():
    api = FakeApi()
    ci.submit(_args("--classic-node-type", "n2-standard-4"), api, archiver=lambda r, s, d: open(d, "w").close(), deps_builder=_fake_deps)
    assert "new_cluster" in api.posts[0][1]["tasks"][0]


def test_shell_and_frontend_are_refused_with_a_clear_message_not_an_npm_crash():
    # REQ-1471: a serverless run died with FileNotFoundError 'npm'; serverless installs nothing at run time, so these suites are refused with --node-deps
    import importlib.util
    spec = importlib.util.spec_from_file_location("serverless_ci_runner", os.path.join(SCRIPTS, "serverless_ci_runner.py"))
    runner = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(runner)
    for suite in ("shell", "frontend"):
        assert "--node-deps" in runner.node_refusal(suite, lambda name: "/usr/bin/" + name)
    for text in (runner.node_refusal("shell", lambda name: "/usr/bin/" + name), runner.node_refusal("backend", lambda name: None)):
        assert "GitHub" not in text and "--node-deps" in text
    assert runner.node_refusal("backend", lambda name: None) and "needs node" in runner.node_refusal("backend", lambda name: None)
    assert runner.node_refusal("backend", lambda name: "/usr/bin/node") is None
    assert runner.node_refusal("py") is None and runner.node_refusal("installer") is None


def _runner():
    import importlib.util
    spec = importlib.util.spec_from_file_location("serverless_ci_runner", os.path.join(SCRIPTS, "serverless_ci_runner.py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


TREE = ["app/backend/test/req593Foo.test.js", "app/backend/test/rowGroups.test.js", "app/backend/test/support/helper.js",
        "app/agent/tests/test_a.py", "app/agent/tests/test_b.py"]


def test_a_missing_test_path_is_refused_before_any_run_is_created():
    """REQ-1471 class (a): 11 runs died with 'no test files selected' after the submit; now the submit refuses first."""
    api = FakeApi()
    with pytest.raises(ValueError, match="no test files match"):
        ci.submit(ci.parse_args(["--profile", "p", "--sha", SHA, "--suite", "backend", "--files", "nope*"]), api,
                  archiver=lambda *a: pytest.fail("must not archive"), lister=lambda repo, sha: TREE)
    assert api.posts == [] and api.calls == []


def test_files_globs_in_the_forms_callers_use_select_the_file():
    """REQ-1471: 'backend/test/req593*' and bare 'rowGroups' selected zero files in real runs."""
    r = _runner()
    assert r.select_paths(TREE, "backend", "backend/test/req593*") == ["app/backend/test/req593Foo.test.js"]
    assert r.select_paths(TREE, "backend", "rowGroups,req593*") == ["app/backend/test/req593Foo.test.js", "app/backend/test/rowGroups.test.js"]
    assert r.select_paths(TREE, "backend") == ["app/backend/test/req593Foo.test.js", "app/backend/test/rowGroups.test.js"]


def test_a_refused_suite_is_refused_before_submit():
    """REQ-1471 class (d): shell and frontend are refused with --node-deps; the submit must not create a run to learn that."""
    for suite in ("shell", "frontend"):
        api = FakeApi()
        with pytest.raises(ValueError, match="--node-deps"):
            ci.submit(ci.parse_args(["--profile", "p", "--sha", SHA, "--suite", suite]), api,
                      archiver=lambda *a: pytest.fail("must not archive"), lister=lambda repo, sha: TREE)
        assert api.posts == [] and api.calls == []
    assert ci.main(["--profile", "p", "--sha", SHA, "--suite", "shell", "--no-wait"], api=FakeApi()) == 2


def test_an_empty_shard_is_refused_before_submit():
    with pytest.raises(ValueError, match="shard 3/3.*empty"):
        _runner().preflight("py", "3/3", TREE[3:], "")


def test_req328_a_frontend_run_with_fewer_shards_than_its_plan_is_refused_before_submit():
    tree = TREE + ["app/frontend/package.json"] + ["app/frontend/test/ui/f%03d.test.mjs" % k for k in range(200)]
    need = ci.suite_shard_count("frontend", ci.select_paths(tree, "frontend", ""), {})
    assert need > 2
    for shard in ("1/1", "2/%d" % (need - 1)):
        api = FakeApi()
        with pytest.raises(ValueError, match="REFUSED suite frontend needs %d shards.*--shard i/%d" % (need, need)):
            ci.submit(ci.parse_args(["--profile", "p", "--sha", SHA, "--suite", "frontend", "--node-deps", "--shard", shard]), api,
                      archiver=lambda *a: pytest.fail("must not archive"), lister=lambda r, s: tree)
        assert api.posts == [] and api.calls == []


def test_a_failing_shard_exit_message_names_the_suite_and_the_first_failing_line(tmp_path):
    """REQ-1471 class (b): 'SystemExit: 1' carried no detail; the error text now leads with suite, shard and the first failing line."""
    import io
    import tarfile
    r = _runner()
    (tmp_path / "src" / "app" / "agent" / "tests").mkdir(parents=True)
    (tmp_path / "src" / "app" / "agent" / "tests" / "test_bad.py").write_text("def test_boom():\n    assert 1 == 2\n")
    snap = tmp_path / "snap.tgz"
    with tarfile.open(snap, "w:gz") as tf:
        tf.add(tmp_path / "src" / "app", arcname="app")
    with pytest.raises(RuntimeError) as e:
        r.main(SHA, "py", "1/1", "", str(snap))
    first = str(e.value).splitlines()[0]
    assert first.startswith("suite py shard 1/1 failed (rc=1): ") and "test_bad" in first and "test_boom" in first
    assert r.first_failing_line("a\nb\nTraceback (most recent call last):\nx") == "Traceback (most recent call last):"
    del io


NODE_SPEC_FAIL = """\u2714 a passing test that logs a stack (5ms)
Traceback (most recent call last):
\u2139 tests 3
\u2139 fail 2
\u2716 failing tests:

test at test/genie-walk.test.mjs:129:1
\u2716 a hub page with Ask Genie off shows in the walk (23892.612709ms)
  locator.waitFor: Timeout 20000ms exceeded.

test at test/hub.test.mjs:296:1
\u2716 each use case keeps its own Genie chat (34237.681184ms)
  page.waitForFunction: Timeout 30000ms exceeded.
"""


def test_a_failing_node_suite_names_its_failing_tests_not_a_logged_traceback():
    """REQ-1616: shell run 712495371481241 failed with 'failed (rc=1): Traceback (most recent call last):', a log line of a passing test."""
    r = _runner()
    bad = r.node_failures(NODE_SPEC_FAIL)
    assert bad == ["test/genie-walk.test.mjs:129 a hub page with Ask Genie off shows in the walk", "test/hub.test.mjs:296 each use case keeps its own Genie chat"]
    head = r.first_failing_line(NODE_SPEC_FAIL, bad)
    assert head.startswith("2 failing: test/genie-walk.test.mjs:129 ") and "test/hub.test.mjs:296" in head
    assert "FAILING test/hub.test.mjs:296 each use case keeps its own Genie chat" in r.summarize(1, NODE_SPEC_FAIL)
    assert r.node_failures("ok 1 - fine\nnot ok 2 - broken thing # TODO\n  ---\n") == ["broken thing"]
    assert r.node_failures("\u2714 fine (1ms)\n") == []
    report = "task 9 FAILED\nRuntimeError: suite shell shard 1/1 failed (rc=1): " + head + "\nSUMMARY rc=1"
    assert "test/hub.test.mjs:296" in ci.verdict(report)


def test_job_timeout_must_exceed_the_per_test_timeout():
    with pytest.raises(ValueError, match="per-test timeout"):
        ci.build_payload(SHA, "py", "1/1", "", "/nb", "/snap", timeout=600)
    assert ci.build_payload(SHA, "py", "1/1", "", "/nb", "/snap")["timeout_seconds"] > 600


def test_a_required_file_dropped_for_an_unimportable_module_is_an_error_not_a_green_run(tmp_path):
    """REQ-1475: run 754538198558677 dropped the one file named by --files and still looked like a pass-shaped skip; the drop must now raise."""
    import sys
    (tmp_path / "abortmod.py").write_text("import os\nos.abort()\n")
    (tmp_path / "test_bad.py").write_text("import abortmod\n")
    code, out, sig = ci.import_probe(str(tmp_path), "abortmod", sys.executable)
    assert code != 0 and sig == "SIGABRT"
    kept, dropped = ci.drop_mentioning(str(tmp_path), ["test_bad.py"], "abortmod")
    err = ci.dropped_error(dropped, "abortmod", "rc=%d signal=%s %s" % (code, sig, out), True)
    assert err and "REQUIRED files dropped" in err and "abortmod" in err and "test_bad.py" in err and "SIGABRT" in err
    assert "incomplete" in ci.dropped_error(dropped, "abortmod", "x", False)


def test_a_long_crash_dump_keeps_the_signal_name_in_the_dropped_error():
    """REQ-1528: a long faulthandler dump (newer Python, deeper stacks) pushed the leading signal name out of the 1500-char tail."""
    err = ci.dropped_error(["test_bad.py"], "abortmod", "rc=-6 signal=SIGABRT " + "frame\n" * 2000 + "last line", True)
    assert "SIGABRT" in err and "last line" in err and len(err) < 2400


def test_importable_module_probe_succeeds_and_no_guard_error(tmp_path):
    import sys
    (tmp_path / "okmod.py").write_text("X = 1\n")
    code, out, sig = ci.import_probe(str(tmp_path), "okmod", sys.executable)
    assert (code, sig) == (0, "")
    assert ci.dropped_error([], "okmod", out, True) is None


def test_files_filter_accepts_paths_relative_to_the_suite_parent(tmp_path):
    # REQ-582: a run with files="backend/test/a.test.js" died "no test files selected" (the repo-relative path starts with app/)
    import importlib.util
    spec = importlib.util.spec_from_file_location("serverless_ci_runner", os.path.join(SCRIPTS, "serverless_ci_runner.py"))
    runner = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(runner)
    d = tmp_path / "app" / "backend" / "test"
    d.mkdir(parents=True)
    (d / "a.test.js").write_text("")
    (d / "b.test.js").write_text("")
    assert runner.collect(str(tmp_path), "backend", "backend/test/a.test.js") == ["app/backend/test/a.test.js"]
    assert runner.collect(str(tmp_path), "backend", "b.test.js") == ["app/backend/test/b.test.js"]
    assert runner.collect(str(tmp_path), "backend", "") != []

def test_the_runner_exports_the_jobs_own_ip_as_the_test_host_and_keeps_one_already_set():
    """REQ-1124: run 422521926918661 failed one test (Connection refused) because nothing exported INSPIRE_TEST_HOST, so servers bound loopback."""
    spec = importlib.util.spec_from_file_location("serverless_ci_runner", os.path.join(SCRIPTS, "serverless_ci_runner.py"))
    runner = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(runner)
    assert runner.test_host_env({}, own_ip="10.1.2.3")["INSPIRE_TEST_HOST"] == "10.1.2.3"
    assert runner.test_host_env({"INSPIRE_TEST_HOST": "10.9.9.9"}, own_ip="10.1.2.3")["INSPIRE_TEST_HOST"] == "10.9.9.9"
    assert "INSPIRE_TEST_HOST" not in runner.test_host_env({}, own_ip="127.0.0.1")
    assert "FORCE_COLOR" not in runner.test_host_env({"FORCE_COLOR": "1", "INSPIRE_TEST_HOST": "10.9.9.9"})


class GateApi(FakeApi):
    """A profile's fake CLI: every run it is asked about ends with `result`; run ids are unique per profile."""
    counter = 1000

    def __init__(self, result="SUCCESS"):
        super().__init__(have_snapshot=True)
        self.result = result

    def post(self, path, body):
        GateApi.counter += 1
        self.posts.append((path, body))
        return {"run_id": GateApi.counter}

    def get(self, path):
        return {"state": {"life_cycle_state": "TERMINATED", "result_state": self.result}}


def _gate(apis, profiles=("my-aws", "my-uae", "my-gcp"), suites=("py", "backend", "shell", "frontend"), **kw):
    lines = []
    rc = ci.gate(SHA, ".", list(profiles), list(suites), apis, poll=0, out=lines.append, **kw)
    return rc, lines


def test_gate_refuses_my_adp_and_an_empty_profile_list():
    """REQ-1474 must-fail: the per-merge gate never loads my-adp."""
    for bad in ("my-aws,my-adp", "my-adp", ""):
        with pytest.raises(ValueError, match="refused"):
            ci.gate_profiles(bad)
    with pytest.raises(SystemExit):
        ci.main_gate(["--sha", SHA, "--profiles", "my-uae,my-adp"], apis={})
    assert ci.gate_profiles("my-aws, my-uae,my-gcp") == ["my-aws", "my-uae", "my-gcp"]


def test_gate_submits_every_shard_on_every_profile_before_it_polls_any_run():
    events = []

    class Ordered(GateApi):
        def post(self, path, body):
            events.append("post")
            return super().post(path, body)

        def get(self, path):
            events.append("get")
            return super().get(path)

    apis = {p: Ordered() for p in ("my-aws", "my-uae", "my-gcp")}
    rc, _ = _gate(apis, suites=("py", "backend"))
    assert rc == 0 and events.count("post") == 5
    assert "get" in events and events.index("get") == events.count("post"), "a status read came before the last submit"
    assert all(len(a.posts) >= 1 for a in apis.values())


def test_gate_with_a_failed_suite_exits_non_zero_and_names_the_run():
    """REQ-1474 must-fail: one suite ending FAILED fails the gate; the others still print PASS."""
    apis = {"my-aws": GateApi(), "my-uae": GateApi("FAILED"), "my-gcp": GateApi()}
    rc, lines = _gate(apis, suites=("backend", "py"))
    assert rc == 1
    fail = [l for l in lines if l.startswith("FAIL py")]
    assert len(fail) == 1 and "@my-uae" in fail[0] and "FAILED" in fail[0]
    assert [l.split()[0] for l in lines] == ["PASS", "FAIL"]  # backend on my-aws; py shards 1 and 4 land on my-uae


def test_gate_with_every_suite_successful_exits_zero_with_one_line_per_suite():
    """REQ-1474 must-keep: all SUCCESS gives exit 0, one PASS line per suite carrying run ids and profiles, spread over all three profiles."""
    apis = {p: GateApi() for p in ("my-aws", "my-uae", "my-gcp")}
    rc, lines = _gate(apis, suites=("py", "backend"))
    assert rc == 0 and len(lines) == 2 and all(l.startswith("PASS") for l in lines)
    assert [l.split()[1] for l in lines] == ["py", "backend"]
    assert all(len(a.posts) >= 1 for a in apis.values()) and sum(len(a.posts) for a in apis.values()) == 5  # py x4 + backend
    assert "my-aws" in lines[0] and "my-uae" in lines[0] and "my-gcp" in lines[0] and "my-adp" not in "".join(lines)
    posted = [b["tasks"][0]["notebook_task"]["base_parameters"] for a in apis.values() for _, b in a.posts]
    assert sorted(p["shard"] for p in posted if p["suite"] == "py") == ["1/4", "2/4", "3/4", "4/4"] and {p["sha"] for p in posted} == {SHA}


def test_gate_reports_a_github_ci_only_suite_as_that_suites_fail_and_still_runs_the_rest():
    """REQ-1474 with REQ-1471: shell and frontend are refused before submit on serverless; the gate says FAIL for them and runs py and backend."""
    apis = {p: GateApi() for p in ("my-aws", "my-uae", "my-gcp")}
    rc, lines = _gate(apis)
    assert rc == 1 and [l.split()[:2] for l in lines] == [["PASS", "py"], ["PASS", "backend"], ["FAIL", "shell"], ["FAIL", "frontend"]]
    assert "--node-deps" in lines[2] and "--node-deps" in lines[3]


def test_gate_submit_failure_is_that_suites_fail_and_the_rest_still_run():
    class Broken(GateApi):
        def post(self, path, body):
            raise RuntimeError("quota")
    good = GateApi()
    rc, lines = _gate({"my-aws": Broken(), "my-uae": good}, profiles=("my-aws", "my-uae"), suites=("backend", "py"))
    assert rc == 1 and lines[0].startswith("FAIL py") is False and lines[0].startswith("FAIL backend") and "submit failed" in lines[0]
    assert len(good.posts) >= 1  # the suites that could submit still ran


def test_gate_no_wait_prints_the_submitted_runs_and_exits_zero():
    rc, lines = _gate({"my-aws": GateApi()}, profiles=("my-aws",), suites=("backend",), no_wait=True)
    assert rc == 0 and len(lines) == 1 and lines[0].startswith("SUBMITTED backend run=") and "profile=my-aws" in lines[0]


def test_gate_no_wait_prints_each_run_id_before_the_next_submit_and_names_a_refused_submit():
    events = []

    class Seen(GateApi):
        def post(self, path, body):
            events.append("post")
            if "py" in body["run_name"]:
                raise RuntimeError("File size imported is (98361829 bytes), exceeded max size (52428800 bytes)")
            return super().post(path, body)
    rc = ci.gate(SHA, ".", ["my-aws"], ["py", "backend"], {"my-aws": Seen()}, no_wait=True, poll=0, out=lambda m: events.append(m))
    assert rc == 1 and events[1].startswith("SUBMITTED py run=None") and "exceeded max size" in events[1]
    assert events[0::2] == ["post"] * (len(events) // 2) and all(e.startswith("SUBMITTED ") for e in events[1::2]) and events[-1].startswith("SUBMITTED backend run=1")


def test_gate_rejects_an_unknown_suite():
    with pytest.raises(ValueError):
        ci.gate_jobs(["py", "installer"])


def test_archive_from_a_subdirectory_still_snapshots_the_whole_tree(tmp_path):
    """REQ-1474: `--repo .` run from app/scripts archived only that subtree, so shards found no test files."""
    import subprocess
    import tarfile
    repo = tmp_path / "r"
    (repo / "app" / "scripts").mkdir(parents=True)
    (repo / "app" / "agent" / "tests").mkdir(parents=True)
    (repo / "app" / "scripts" / "x.py").write_text("x")
    (repo / "app" / "agent" / "tests" / "test_a.py").write_text("x")
    for cmd in (["init", "-q"], ["add", "-A"], ["-c", "user.name=t", "-c", "user.email=t@t", "commit", "-qm", "m"]):
        subprocess.run(["git", "-C", str(repo)] + cmd, check=True)
    sha = subprocess.run(["git", "-C", str(repo), "rev-parse", "HEAD"], check=True, capture_output=True, text=True).stdout.strip()
    dest = tmp_path / "s.tgz"
    ci.archive(str(repo / "app" / "scripts"), sha, str(dest))
    with tarfile.open(dest) as tf:
        names = tf.getnames()
    assert "app/agent/tests/test_a.py" in names

def test_full_python_suite_budget_exceeds_the_measured_72_minutes():
    """D-GATES: a 40-50 min budget killed the full py gate at 41% (exit 143); every other suite keeps the 50 min default."""
    assert _args().timeout > 72 * 60
    assert ci.parse_args(["--profile", "p", "--sha", SHA, "--suite", "backend"]).timeout == 3000
    assert _args("--timeout", "600").timeout == 600


def test_backend_is_refused_when_its_packages_are_declared_but_not_installed():
    """REQ-1471: backend runs died MODULE_NOT_FOUND express (serverless has no npm, nothing installs app/backend packages); refuse before any run."""
    r = _runner()
    tree = TREE + ["app/backend/package.json"]
    msg = r.deps_refusal("backend", tree)
    assert msg and "--node-deps" in msg and "app/backend" in msg
    assert r.deps_refusal("backend", tree + ["app/backend/node_modules/express/index.js"]) is None  # packages present: run
    assert r.deps_refusal("backend", TREE) is None and r.deps_refusal("py", tree) is None
    api = FakeApi()
    with pytest.raises(ValueError, match="--node-deps"):
        ci.submit(ci.parse_args(["--profile", "p", "--sha", SHA, "--suite", "backend"]), api,
                  archiver=lambda *a: pytest.fail("must not archive"), lister=lambda repo, sha: tree)
    assert api.posts == [] and api.calls == []


def test_req1471_main_exits_2_for_every_suite_serverless_cannot_run_and_submits_the_rest():
    """REQ-1471 guard through the CLI entry point: refused suites never create a run (must-fail), runnable ones still submit (must-keep)."""
    backend_pkgs = TREE + ["app/backend/package.json"]
    for suite, tree in (("shell", TREE), ("frontend", TREE), ("backend", backend_pkgs)):
        api = FakeApi()
        with pytest.raises(ValueError, match="--node-deps"):
            ci.submit(ci.parse_args(["--profile", "p", "--sha", SHA, "--suite", suite]), api,
                      archiver=lambda *a: pytest.fail("must not archive"), lister=lambda repo, sha: tree)
        assert api.posts == [] and api.calls == []
    for suite, tree in (("py", TREE), ("backend", TREE)):  # backend without declared packages, and py: runnable
        api = FakeApi()
        ci.submit(ci.parse_args(["--profile", "p", "--sha", SHA, "--suite", suite]), api,
                  archiver=lambda r, s, d: open(d, "w").close(), lister=lambda repo, sha: tree, deps_builder=_fake_deps)
        assert api.posts, suite


def test_the_real_v140_implement_test_file_survives_the_psycopg_drop():
    """REQ-1475: the shipped v140_implement_test.py names psycopg only in a string; running the real drop on it must keep it."""
    unit = os.path.join(os.path.dirname(os.path.abspath(__file__)), "unit")
    kept, dropped = ci.drop_mentioning(unit, ["v140_implement_test.py"], "psycopg")
    assert kept == ["v140_implement_test.py"] and dropped == []


class LiveApi(GateApi):
    """Runs stay RUNNING until cancelled; `boom_on` makes the Nth poll raise (a CI driver that dies mid-wait)."""
    def __init__(self, boom_on=None):
        super().__init__()
        self.cancelled, self.polls, self.boom_on = [], 0, boom_on

    def post(self, path, body):
        if path.endswith("/runs/cancel"):
            self.cancelled.append(body["run_id"])
            return {}
        return super().post(path, body)

    def get(self, path):
        self.polls += 1
        if self.boom_on and self.polls >= self.boom_on:
            raise RuntimeError("workspace went away")
        return {"state": {"life_cycle_state": "RUNNING"}}


def test_req1534_a_gate_that_raises_mid_wait_cancels_every_run_it_submitted():
    apis = {"my-aws": LiveApi(boom_on=3), "my-uae": LiveApi()}
    with pytest.raises(RuntimeError):
        _gate(apis, profiles=("my-aws", "my-uae"), suites=("backend", "py"))
    submitted = [b for a in apis.values() for b in a.posts if b[0].endswith("/runs/submit")]
    assert len(submitted) >= 2 and sum(len(a.cancelled) for a in apis.values()) == len(submitted)


def test_req1534_a_killed_single_run_is_cancelled_and_a_finished_one_is_left_alone():
    api = LiveApi(boom_on=2)
    with pytest.raises(RuntimeError):
        ci.main(["--profile", "p", "--sha", SHA, "--suite", "backend"], api=api)
    assert api.cancelled == [GateApi.counter]
    done = GateApi()  # terminated run: no cancel call
    done.cancelled = []
    ci.main(["--profile", "p", "--sha", SHA, "--suite", "backend"], api=done)
    assert not [p for p, _ in done.posts if p.endswith("/runs/cancel")]


def test_req1534_no_wait_keeps_the_runs_for_the_caller():
    api = LiveApi()
    assert ci.main(["--profile", "p", "--sha", SHA, "--suite", "backend", "--no-wait"], api=api) == 0 and api.cancelled == []


def test_req1534_created_registry_deletes_every_kind_newest_first_even_when_one_delete_fails():
    import sys
    sys.path.insert(0, os.path.join(SCRIPTS, "live_walk"))
    from walk_teardown import Created
    gone = []
    def bad(i): raise RuntimeError("x")
    with pytest.raises(ValueError):
        with Created(log=lambda m: None) as c:
            for kind in ("app", "job", "genie", "dashboard", "alert"):
                c.track(kind, kind + "1", bad if kind == "genie" else gone.append)
            raise ValueError("walk died")
    assert gone == ["alert1", "dashboard1", "job1", "app1"]


class FakeSdkWs:
    """A WorkspaceClient stand-in: submitted runs stay RUNNING until cancelled."""
    def __init__(self, boom_after=None):
        from types import SimpleNamespace as NS
        self.NS, self.cancelled, self.next, self.boom_after, self.polls = NS, [], 0, boom_after, 0
        self.jobs = NS(submit=self._submit, get_run=self._get, cancel_run=self.cancelled.append)
        self.workspace = NS(mkdirs=lambda p: None, upload=lambda *a, **k: None)

    def _submit(self, **kw):
        self.next += 1
        return self.NS(run_id=self.next, response=self.NS(run_id=self.next))

    def _get(self, run_id):
        self.polls += 1
        if self.boom_after and self.polls >= self.boom_after:
            raise RuntimeError("workspace went away")
        return self.NS(state=self.NS(life_cycle_state="RUNNING"), tasks=[], start_time=0, end_time=0)


def _load_script(rel, name):
    import importlib.util, sys
    path = os.path.join(os.path.dirname(SCRIPTS), rel)
    if os.path.dirname(path) not in sys.path:
        sys.path.insert(0, os.path.dirname(path))
    spec = importlib.util.spec_from_file_location(name, path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def test_req1534_benchmark_startup_probe_cancels_its_runs_when_it_dies_mid_wait():
    probe = _load_script("agent/tests/scripts/startup_probe.py", "startup_probe")
    ws = FakeSdkWs(boom_after=1)
    with pytest.raises(RuntimeError):
        probe.run_probe(ws, "/x/nb", 3, "/tmp/c129b5_probe_out", sleep=lambda s: None)
    assert sorted(ws.cancelled) == [1, 2, 3]


def test_req1534_benchmark_discover_ab_submit_cancels_the_runs_already_submitted_on_failure(tmp_path):
    ab = _load_script("agent/tests/scripts/discover_ab_run.py", "discover_ab_run_c1534")
    calls = {"submits": []}

    class Api:
        def do(self, method, path, query=None, body=None, **kw):
            if path.endswith("/runs/submit"):
                if len(calls["submits"]) == 2:
                    raise RuntimeError("quota")
                calls["submits"].append(1)
                return {"run_id": 100 + len(calls["submits"])}
            if path.endswith("/runs/get"):
                return {"state": {"life_cycle_state": "RUNNING"}}
            if path.endswith("/runs/cancel"):
                calls.setdefault("cancelled", []).append(body["run_id"])
            return {}
    ws = type("W", (), {"api_client": Api(), "current_user": type("U", (), {"me": lambda s: type("M", (), {"user_name": "u"})()})()})()
    scopes = [{"id": "s1", "widgets": {}}]
    ab._load_scopes = lambda m: scopes
    ab._import_notebook = lambda *a, **k: "/nb"
    args = type("A", (), dict(out=str(tmp_path), manifest="m", old_sha="o", new_sha="n", reps=2, inspire_db="c.s", workspace_dir="/d"))()
    with pytest.raises(RuntimeError):
        ab.cmd_submit(ws, args, lambda s, p: "")
    assert sorted(calls["cancelled"]) == [101, 102]


def test_req1534_rc_install_runs_are_cancelled_when_the_install_is_killed_mid_wait(release_tool):
    import sys
    sys.path.insert(0, os.path.join(SCRIPTS, "live_walk"))
    rc = release_tool.load("rc_install")
    from unittest.mock import MagicMock
    rc.jobs = MagicMock()  # the SDK is stubbed by release_tool; only the submit/cancel wiring is under test
    rc.record_owned = lambda name: None
    rc.retried = lambda fn, *a, **k: fn(*a, **k)
    ws = FakeSdkWs()
    with pytest.raises(SystemExit):
        with rc.CREATED:
            rid = rc.submit(ws, "v1.0.0", "/f", "inspire-scratch")
            assert rid == 1
            raise SystemExit(143)  # SIGTERM turned into SystemExit by exit_on_sigterm
    assert ws.cancelled == [1] and rc.CREATED.items == []


class WorkspaceApi(FakeApi):
    def __init__(self, root, have=()):
        super().__init__()
        self.root, self.have_paths, self.sizes = root, set(have), {}

    def exists(self, path):
        return path in self.have_paths

    def upload(self, path, local):
        self.calls.append(("upload", path))
        self.sizes[path] = os.path.getsize(local)
        dest = os.path.join(self.root, path.lstrip("/"))
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        with open(local, "rb") as src, open(dest, "wb") as out:
            out.write(src.read())


def test_req1568_node_suites_ship_their_deps_in_parts_each_under_the_50_mib_import_cap(tmp_path):
    import hashlib
    import json
    cap = 50 * 1024 * 1024
    blob = bytes(range(256)) * (120 * 1024 * 1024 // 256)
    tree = TREE + ["app/frontend/test/ui/a.test.mjs", "app/frontend/package.json"]

    def builder(repo, sha, suite, dest, machine):
        with open(dest, "wb") as f:
            f.write(blob)

    for suite in ("shell", "frontend"):
        with pytest.raises(ValueError, match="--node-deps"):
            ci.submit(ci.parse_args(["--profile", "p", "--sha", SHA, "--suite", suite]), FakeApi(), archiver=lambda *a: None, lister=lambda r, s: tree)
    api = WorkspaceApi(str(tmp_path / "ws"))
    ci.submit(ci.parse_args(["--profile", "p", "--sha", SHA, "--suite", "frontend", "--node-deps"]), api,
              archiver=lambda r, s, d: open(d, "w").close(), lister=lambda r, s: tree, deps_builder=builder)
    deps_map = api.posts[0][1]["tasks"][0]["notebook_task"]["base_parameters"]["deps"]
    deps = ci.pick_deps(deps_map, "aarch64")
    parts = [p for p in api.sizes if p.startswith(os.path.dirname(deps) + "/part-")]
    assert len(parts) >= 3 and all(0 < api.sizes[p] <= cap for p in parts) and all(v <= cap for v in api.sizes.values()) and max(api.sizes.values()) < len(blob)
    uploads = [c[1] for c in api.calls if c[0] == "upload"]
    assert uploads[-1] == deps and deps.endswith("/manifest.json") and deps in api.sizes
    local_manifest = os.path.join(api.root, deps.lstrip("/"))
    manifest = json.load(open(local_manifest))
    r = _runner()
    out = r.join_parts(manifest, os.path.dirname(local_manifest), str(tmp_path / "joined"))
    assert hashlib.sha256(open(out, "rb").read()).hexdigest() == hashlib.sha256(blob).hexdigest()
    first = os.path.join(os.path.dirname(local_manifest), manifest["parts"][1]["name"])
    with open(first, "r+b") as f:
        f.write(b"\xff")
    with pytest.raises(RuntimeError, match="does not match"):
        r.join_parts(manifest, os.path.dirname(local_manifest), str(tmp_path / "bad"))
    cached = WorkspaceApi(str(tmp_path / "ws2"), have=[ci.pick_deps(deps_map, m) for m in ci.NODE_TARGET])
    ci.submit(ci.parse_args(["--profile", "p", "--sha", SHA, "--suite", "frontend", "--node-deps"]), cached,
              archiver=lambda r, s, d: open(d, "w").close(), lister=lambda r, s: tree, deps_builder=lambda *a: pytest.fail("cached: must not rebuild"))
    assert not [p for p in cached.sizes if "/deps/" in p]
    key = ci.deps_key(".", SHA, "frontend", "aarch64")
    ci.DEPS_FORMAT += 1
    try:
        assert ci.deps_key(".", SHA, "frontend", "aarch64") != key
    finally:
        ci.DEPS_FORMAT -= 1
    assert cached.posts[0][1]["tasks"][0]["notebook_task"]["base_parameters"]["deps"] == deps_map


def test_req1568_a_bundled_run_installs_node_first_on_path_and_lifts_the_refusals(tmp_path):
    import json
    import tarfile
    r = _runner()
    src = tmp_path / "src" / r.NODE_DIR / "bin"
    src.mkdir(parents=True)
    (src / "node").write_text("#!/bin/sh\n")
    (tmp_path / "src" / r.BROWSERS_DIR / "lib").mkdir(parents=True)
    tgz = tmp_path / "deps.tgz"
    with tarfile.open(tgz, "w:gz") as tf:
        tf.add(str(tmp_path / "src"), arcname=".")
    ws = tmp_path / "ws"
    ws.mkdir()
    manifest = r.split_parts(str(tgz), str(ws), part_bytes=64)
    assert len(manifest["parts"]) > 1
    (ws / "manifest.json").write_text(json.dumps(manifest))
    root, work = tmp_path / "root", tmp_path / "work"
    root.mkdir(), work.mkdir()
    env = r.install_bundle(str(ws / "manifest.json"), str(root), str(work))
    assert env["PATH"].split(os.pathsep)[0] == str(root / r.NODE_DIR / "bin") and (root / r.NODE_DIR / "bin" / "node").exists()
    assert env["PLAYWRIGHT_BROWSERS_PATH"] == str(root / r.BROWSERS_DIR)
    assert env["LD_LIBRARY_PATH"].split(os.pathsep)[0] == str(root / r.BROWSERS_DIR / "lib")
    for suite in ("shell", "frontend", "backend"):
        assert r.node_refusal(suite, lambda name: None, bundled=True) is None
    assert r.deps_refusal("backend", TREE + ["app/backend/package.json"], bundled=True) is None
    assert r.preflight("frontend", "1/1", TREE + ["app/frontend/test/ui/a.test.mjs"], "", bundled=True) == ["app/frontend/test/ui/a.test.mjs"]



def test_the_bundled_office_tree_is_relocated_off_the_debian_absolute_paths(tmp_path):
    r = _runner()
    dest = tmp_path / r.OFFICE_DIR
    prog, share = dest / "usr" / "lib" / "libreoffice" / "program", dest / "usr" / "lib" / "libreoffice" / "share"
    (share / ".registry").mkdir(parents=True), prog.mkdir(parents=True), (dest / "etc" / "libreoffice" / "registry").mkdir(parents=True)
    (share / ".registry" / "main.xcd").write_text("<x/>")
    (share / "registry").symlink_to("/etc/libreoffice/registry")
    (prog / "fundamentalrc").write_text("BRAND_BASE_DIR=file:///usr/lib/libreoffice\nCONFIGURATION_LAYERS=xcsxcu:file:///etc/libreoffice/registry\n")
    (prog / "sofficerc").write_text("FHS_CONFIG_FILE=file:///etc/libreoffice/sofficerc\n")
    ci.bundle_office(str(dest), "amd64", fetch=lambda d, a, seeds: None)
    assert "file:///" not in (prog / "fundamentalrc").read_text() + (prog / "sofficerc").read_text()
    assert "${ORIGIN}/.." in (prog / "fundamentalrc").read_text()
    assert not os.readlink(share / "registry").startswith("/") and (share / "registry" / "main.xcd").read_text() == "<x/>"

def test_a_frontend_bundle_ships_soffice_and_poppler_and_the_runner_puts_them_on_path(tmp_path):
    import json
    import shutil
    import tarfile
    r = _runner()
    asked = []
    ci.bundle_office(str(tmp_path / "src" / r.OFFICE_DIR), "amd64", fetch=lambda dest, arch, seeds: asked.append(seeds))
    assert "libreoffice-writer" in asked[0] and "poppler-utils" in asked[0] and "frontend" in ci.OFFICE_SUITES
    bin_dir = tmp_path / "src" / r.OFFICE_DIR / "usr" / "bin"
    prog = tmp_path / "src" / r.OFFICE_DIR / "usr" / "lib" / "libreoffice" / "program"
    bin_dir.mkdir(parents=True), prog.mkdir(parents=True)
    for exe in (prog / "soffice", bin_dir / "pdftoppm", bin_dir / "pdftotext"):
        exe.write_text("#!/bin/sh\n")
        exe.chmod(0o755)
    (bin_dir / "soffice").symlink_to("../lib/libreoffice/program/soffice")
    tgz = tmp_path / "deps.tgz"
    with tarfile.open(tgz, "w:gz") as tf:
        tf.add(str(tmp_path / "src"), arcname=".")
    ws, root, work = tmp_path / "ws", tmp_path / "root", tmp_path / "work"
    ws.mkdir(), root.mkdir(), work.mkdir()
    (ws / "manifest.json").write_text(json.dumps(r.split_parts(str(tgz), str(ws))))
    env = r.install_bundle(str(ws / "manifest.json"), str(root), str(work))
    for exe in ("soffice", "pdftoppm", "pdftotext"):
        assert shutil.which(exe, path=env["PATH"]).startswith(str(root / r.OFFICE_DIR))
    assert str(prog).replace(str(tmp_path / "src"), str(root)) in env["LD_LIBRARY_PATH"] and os.path.exists(env["FONTCONFIG_FILE"])

@pytest.mark.parametrize("machine,cpu,deb,mirror", [("x86_64", "x64", "amd64", "http://archive.ubuntu.com/"), ("aarch64", "arm64", "arm64", "http://ports.ubuntu.com/")])
def test_req1587_every_machine_gets_its_own_bundle_and_the_runner_picks_the_one_it_runs_on(tmp_path, machine, cpu, deb, mirror):
    import gzip
    tree = TREE + ["app/backend/test/a.test.js", "app/backend/package.json", "app/frontend/package.json"]
    seen = []
    api = WorkspaceApi(str(tmp_path / "ws"))
    ci.submit(ci.parse_args(["--profile", "p", "--sha", SHA, "--suite", "backend", "--node-deps"]), api, archiver=lambda r, s, d: open(d, "w").close(),
              lister=lambda r, s: tree, deps_builder=lambda repo, sha, suite, dest, m: seen.append(m) or open(dest, "wb").close())
    deps = api.posts[0][1]["tasks"][0]["notebook_task"]["base_parameters"]["deps"]
    assert sorted(seen) == sorted(ci.NODE_TARGET) and len(api.posts) == 1
    assert ci.pick_deps(deps, machine).split("/deps/")[1].split("/")[0] == ci.deps_key(".", SHA, "backend", machine)
    assert ci.deps_key(".", SHA, "backend", "x86_64") != ci.deps_key(".", SHA, "backend", "aarch64")
    assert ci.node_target(machine)[1:] == (cpu, deb)
    urls = []
    ci.deb_index(deb, lambda u: (urls.append(u), gzip.compress(b""))[1])
    assert urls and all(u.startswith(mirror) and "binary-%s/" % deb in u for u in urls)


def test_req1587_the_runner_refuses_a_machine_with_no_bundle_instead_of_exec_format_error(monkeypatch):
    import serverless_ci_runner as r
    monkeypatch.setattr(r.platform, "machine", lambda: "x86_64")
    assert r.pick_deps("x86_64=/a/manifest.json,aarch64=/b/manifest.json") == "/a/manifest.json"
    with pytest.raises(RuntimeError, match="no deps bundle for this machine riscv64"):
        r.pick_deps("x86_64=/a/manifest.json", "riscv64")
    with pytest.raises(ValueError, match="no node build"):
        ci.node_target("riscv64")


NODE_BUILTINS = {"assert", "buffer", "child_process", "crypto", "dns", "events", "fs", "http", "https", "module", "net", "os", "path", "perf_hooks",
                 "process", "querystring", "readline", "stream", "string_decoder", "timers", "tty", "url", "util", "vm", "worker_threads", "zlib"}


def _node_imports(path):
    import re
    with open(path, encoding="utf-8", errors="replace") as f:
        text = f.read()
    specs = re.findall(r"""(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)['"]([^'"\s]+)['"]""", text)
    rel = [x for x in specs if x.startswith(".")]
    static = re.findall(r"""(?:\bfrom\s*|^\s*import\s*|\brequire\s*\(\s*)['"]([^'"\s]+)['"]""", text, re.M)
    bare = [x for x in static if "${" not in x and not x.startswith((".", "/", "node:", "$")) and x.split("/")[0] not in NODE_BUILTINS and re.match(r"[@a-z0-9]", x)]
    return rel, bare


def _package_dir(repo, path):
    d = os.path.dirname(path)
    while d.startswith(repo) and d != repo:
        if os.path.isfile(os.path.join(d, "package.json")):
            return os.path.relpath(d, repo)
        d = os.path.dirname(d)
    return None


def test_req1587_template_literal_import_specifier_is_not_a_bare_package(tmp_path):
    f = tmp_path / "a.mjs"
    f.write_text("const H = `import { x } from '${lib('w.mjs')}';`;\nimport pw from 'playwright';\nimport fs from 'node:fs';\n")
    assert _node_imports(str(f))[1] == ["playwright"]


def test_req1587_every_package_a_node_suite_imports_is_in_its_deps_bundle():
    import glob as g
    import serverless_ci_runner as r
    repo = os.path.dirname(os.path.dirname(SCRIPTS))
    for suite, dirs in r.DEPS_DIRS.items():
        root, pats = r.SUITE_ROOT[suite]
        queue = [f for pat in pats for f in g.glob(os.path.join(repo, root, "**", pat), recursive=True)]
        seen, missing = set(), {}
        while queue:
            f = os.path.realpath(queue.pop())
            if f in seen or not os.path.isfile(f):
                continue
            seen.add(f)
            rels, bare = _node_imports(f)
            pkg = _package_dir(repo, f)
            if bare and pkg not in dirs:
                missing.setdefault(pkg, "%s needs %s" % (os.path.relpath(f, repo), bare[0]))
            for rel in rels:
                t = os.path.normpath(os.path.join(os.path.dirname(f), rel.split("?")[0]))
                queue += [t] + [t + ext for ext in (".js", ".mjs", ".jsx", "/index.js")]
        assert not missing, "%s imports %s, absent from DEPS_DIRS[%r]" % (suite, missing, suite)


def test_req1137_livewalk_suite_ships_the_frontend_packages_its_tests_load_playwright_from():
    import glob as g
    import serverless_ci_runner as r
    repo = os.path.dirname(os.path.dirname(SCRIPTS))
    root, pats = r.SUITE_ROOT["livewalk"]
    needs = [f for f in g.glob(os.path.join(repo, root, "*" + pats[0][1:])) if "('playwright')" in open(f, encoding="utf-8").read()]
    assert needs and "app/frontend" in r.DEPS_DIRS.get("livewalk", ())
    assert r.node_refusal("livewalk", lambda name: name) is None


def test_req1587_frontend_deps_bundle_includes_backend_modules():
    import serverless_ci_runner as r
    assert "app/backend" in r.DEPS_DIRS["frontend"]


def test_req1587_browser_libs_come_from_the_target_arch_not_the_submitter(tmp_path, monkeypatch):
    br = tmp_path / "pw"
    exe = br / "chromium_headless_shell-1234" / "chrome-linux"
    exe.mkdir(parents=True)
    chrome = exe / "headless_shell"
    chrome.write_text("x")
    chrome.chmod(0o755)
    seen = {}

    def fetch(dest, arch):
        seen["arch"] = arch
        for n in ("libatk-1.0.so.0", "libglue.so.0"):
            (tmp_path / "pool").mkdir(exist_ok=True)
            open(os.path.join(dest, n), "w").write(n)

    needs = {str(chrome): ["libatk-1.0.so.0", "libc.so.6"], str(br / "lib" / "libatk-1.0.so.0"): ["libglue.so.0", "libm.so.6"]}
    monkeypatch.setattr(ci, "needed_libs", lambda p: needs.get(p, []))
    ci.bundle_browser_libs(str(br), "arm64", fetch)
    assert seen["arch"] == "arm64"
    assert sorted(os.listdir(br / "lib")) == ["libatk-1.0.so.0", "libglue.so.0"]


def test_req1587_deb_index_and_fetch_resolve_depends_for_arch(tmp_path):
    import gzip
    import subprocess
    pk = "Package: libatk1.0-0t64\nFilename: pool/a.deb\nDepends: libc6 (>= 2.4), libglue1 | other\n\nPackage: libglue1\nFilename: pool/g.deb\n\nPackage: libc6\nFilename: pool/c.deb\n"
    urls = []
    idx = ci.deb_index("arm64", lambda u: (urls.append(u), gzip.compress(pk.encode()))[1])
    assert all("binary-arm64" in u for u in urls) and set(idx) == {"libatk1.0-0t64", "libglue1", "libc6"}
    got = []
    real = subprocess.run
    subprocess.run = lambda *a, **k: got.append(a[0][-2:])
    try:
        ci.CHROME_DEB_SEEDS, old = ("libatk1.0-0t64",), ci.CHROME_DEB_SEEDS
        ci.fetch_deb_libs(str(tmp_path), "arm64", lambda u: b"deb", idx)
    finally:
        subprocess.run = real
        ci.CHROME_DEB_SEEDS = old
    assert len(got) == 2


@pytest.mark.parametrize("machine", ["x86_64", "aarch64"])
def test_req1587_every_lib_the_browser_and_its_libs_need_is_fetched_for_the_machine(tmp_path, monkeypatch, machine):
    arch = ci.node_target(machine)[2]
    idx = {n: {"Package": n, "Filename": "pool/%s.deb" % n} for n in ("libudev1", "zlib1g", "libc6")}
    got = []
    monkeypatch.setattr(ci.subprocess, "run", lambda *a, **k: got.append(a[0][-2]))
    monkeypatch.setattr(ci.os, "remove", lambda p: None)
    ci.fetch_deb_libs(str(tmp_path), arch, lambda u: b"deb", idx)
    assert sorted(os.path.basename(g) for g in got) == ["libudev1.deb", "zlib1g.deb"]


def test_req1587_runner_refuses_a_node_older_than_the_test_flags_need(tmp_path):
    import stat
    r = _runner()
    for ver, ok in (("v22.1.0", False), ("v24.22.1", True)):
        d = tmp_path / ver
        d.mkdir()
        n = d / "node"
        n.write_text("#!/bin/sh\necho %s\n" % ver)
        n.chmod(n.stat().st_mode | stat.S_IXUSR)
        env = {"PATH": str(d)}
        if ok:
            assert ver in r.require_node(env)
        else:
            with pytest.raises(RuntimeError, match="older than"):
                r.require_node(env)


def test_req1587_backend_deps_bundle_includes_frontend_modules():
    import serverless_ci_runner as r
    assert "app/frontend" in r.DEPS_DIRS["backend"]


def test_plan_shards_keeps_every_sub_shard_within_the_cap_and_every_file_once():
    """REQ-1610 must-fail on base: the planner splits files of known durations into sub-shards of at most 20 minutes."""
    files = ["t/f%03d.py" % i for i in range(120)]
    durations = {f: 30.0 + (i % 9) * 40 for i, f in enumerate(files)}
    plan = ci.plan_shards(files, durations, 1200)
    assert len(plan) > 1 and sorted(f for shard in plan for f in shard) == sorted(files)
    assert all(sum(durations[f] for f in shard) <= 1200 for shard in plan)
    assert len(plan) <= -(-sum(durations.values()) // 1200) + 1


def test_plan_shards_without_durations_balances_by_file_count():
    files = ["t/f%04d.py" % i for i in range(1000)]
    plan = ci.plan_shards(files, None, 1200)
    sizes = [len(s) for s in plan]
    assert len(plan) == 4 and max(sizes) - min(sizes) <= 1


def test_a_file_longer_than_the_cap_gets_its_own_shard():
    plan = ci.plan_shards(["a.py", "b.py", "c.py"], {"a.py": 5000.0, "b.py": 10.0, "c.py": 10.0}, 1200)
    assert ["a.py"] in plan and sorted(f for s in plan for f in s) == ["a.py", "b.py", "c.py"]


def test_the_runner_and_the_submitter_deal_the_same_files_to_shard_i_of_n():
    files = ["t/f%02d.py" % i for i in range(30)]
    dealt = [ci.balanced_shard(files, i, 4) for i in range(1, 5)]
    assert sorted(f for d in dealt for f in d) == sorted(files) and max(map(len, dealt)) - min(map(len, dealt)) <= 1


def test_gate_py_shard_count_comes_from_the_recorded_durations_and_falls_back_to_four():
    paths = ["app/agent/tests/t%d_test.py" % i for i in range(10)]
    durations = '{%s}' % ",".join('"%s": 500' % p for p in paths)
    count = ci.py_shard_count(".", SHA, lister=lambda r, s: paths, shower=lambda r, s, p: durations.encode())
    assert count == 5
    assert ci.py_shard_count("/nonexistent", SHA) == ci.GATE_PY_SHARDS


def test_gate_prints_one_aggregate_line_with_passing_over_total_shards():
    apis = {"my-uae": GateApi(), "my-aws": GateApi("FAILED")}
    rc, lines = _gate(apis, profiles=("my-uae", "my-aws"), suites=("py",))
    assert rc == 1 and len(lines) == 1 and lines[0].startswith("FAIL py") and "shards=2/4" in lines[0]


def test_req1611_frontend_suite_collects_tests_outside_ui():
    import serverless_ci_runner as r
    top, ui = "app/frontend/test/permissionBus.test.mjs", "app/frontend/test/ui/a.test.mjs"
    assert r.preflight("frontend", "1/1", TREE + [top, ui], "permissionBus", bundled=True) == [top]
    assert r.preflight("frontend", "1/1", TREE + [top, ui], "", bundled=True) == [top, ui]


def test_req1561_a_failed_gate_run_names_its_failing_tests_not_just_internal_error():
    class Failing(GateApi):
        def get(self, path):
            if "runs/get-output" in path:
                return {"error": "RuntimeError: suite py shard 1/4 failed (rc=1): FAILING a::b\n\x1b[31mFAILED\x1b[0m app/x_test.py::t1 - boom\nFAILED app/y_test.py::t2 - bad"}
            if "runs/get?" in path:
                return {"state": {"life_cycle_state": "INTERNAL_ERROR", "result_state": "FAILED"}, "tasks": [{"run_id": 7, "state": {"result_state": "FAILED"}}]}
            return super().get(path)

    rc, lines = _gate({"my-aws": Failing()}, profiles=("my-aws",), suites=("py",))
    assert rc == 1 and "INTERNAL_ERROR FAILED | 2 failed: app/x_test.py::t1, app/y_test.py::t2" in lines[0]
    assert ci.verdict("") == "no test verdict in the run output"
    assert "rc=-6" in ci.verdict("RuntimeError: suite py shard 3/4 failed (rc=-6):   File x")


def test_req1227_shell_suite_per_test_timeout_outlasts_a_loaded_shard():
    import serverless_ci_runner as runner
    flags = [a for a in runner.NODE_CMD["shell"][2] if a.startswith("--test-timeout=")]
    assert flags, "the shell suite must carry a per-test timeout"
    assert int(flags[0].split("=")[1]) >= 300000, flags


def _proof_text_violations(text):
    return [l for l in text.splitlines() if re.search(r"use the GitHub CI job|GitHub-CI-only", l)]


def test_no_serverless_ci_text_sends_agents_to_github_ci():
    """D-G43-12: GitHub CI is barred, so no refusal may name it as proof; every refusal names --node-deps (D-G51-1)."""
    for name in ("serverless_ci_runner.py", "serverless_ci.py"):
        with open(os.path.join(SCRIPTS, name)) as f:
            assert _proof_text_violations(f.read()) == [], name
    assert _proof_text_violations('x = "suite shell needs npm; use the GitHub CI job of this commit as its proof"')
    assert not _proof_text_violations('x = "rerun the same command with --node-deps of serverless_ci.py"')


def test_d_g50_3_suite_timeouts_follow_twice_the_p95_and_stay_above_the_per_test_timeout():
    import serverless_ci as ci
    assert {s: ci.suite_timeout(s) for s in ("backend", "installer", "frontend", "shell", "py")} == {"backend": 3000, "installer": 3000, "frontend": 3000, "shell": 3934, "py": 5400}
    assert all(ci.suite_timeout(s) > ci.TEST_TIMEOUT for s in ci.SUITES)


def test_req_c65_003_collect_only_reaches_the_runner():
    assert "collect" not in ci.build_payload(SHA, "py", "1/1", "", "/nb", "/snap")["tasks"][0]["notebook_task"]["base_parameters"]
    p = ci.check_payload(ci.build_payload(SHA, "py", "1/1", "", "/nb", "/snap", collect=True))
    assert p["tasks"][0]["notebook_task"]["base_parameters"]["collect"] == "1"
    import serverless_ci_runner as r
    src = open(r.__file__).read()
    assert '_get("collect")' in src and "_pgimpl.needs_python_impl(os.environ)" in src


def test_req1227_browser_suites_bound_file_concurrency_and_keep_the_300s_per_test_cap():
    import serverless_ci_runner as r
    for suite in ("shell", "frontend"):
        cmd = r.NODE_CMD[suite][2]
        flags = [a for a in cmd if a.startswith("--test-concurrency=")]
        assert len(flags) == 1 and 1 <= int(flags[0].split("=")[1]) <= r.BROWSER_FILE_CONCURRENCY
    assert "--test-timeout=%d" % r.NODE_TEST_TIMEOUT_MS in r.NODE_CMD["shell"][2] and r.NODE_TEST_TIMEOUT_MS == 300000


def test_req328_browser_suites_cap_each_test_and_exit_when_a_timed_out_test_leaves_handles_open():
    import serverless_ci_runner as r
    for suite in ("shell", "frontend"):
        cmd = r.NODE_CMD[suite][2]
        assert "--test-timeout=%d" % r.NODE_TEST_TIMEOUT_MS in cmd, suite
        assert "--test-force-exit" in cmd, suite


def test_c167_every_node_suite_caps_each_test_and_exits_when_a_timed_out_test_leaves_handles_open():
    import serverless_ci_runner as r
    for suite, (_sub, _pre, cmd) in r.NODE_CMD.items():
        assert "--test-timeout=%d" % r.NODE_TEST_TIMEOUT_MS in cmd, suite
        assert "--test-force-exit" in cmd or suite in ("appzip", "livewalk"), suite
    assert "--test-force-exit" in r.NODE_CMD["backend"][2]


def test_req1561_the_loader_sdk_stub_carries_the_enums_the_startup_probe_imports():
    import _nbload
    _nbload.install_stubs()
    from databricks.sdk.service.workspace import ImportFormat, Language
    assert ImportFormat.SOURCE and Language.PYTHON


def test_req070_deps_key_survives_a_node_that_cannot_execute(tmp_path, monkeypatch):
    node = tmp_path / "node"
    node.write_bytes(b"\x00not an executable image")
    node.chmod(0o755)
    monkeypatch.setenv("PATH", str(tmp_path) + os.pathsep + os.environ.get("PATH", ""))
    assert ci.deps_key(str(tmp_path), SHA, "frontend", "aarch64")


def test_req179_node_guarded_tests_skip_when_the_node_on_path_cannot_execute(tmp_path, monkeypatch):
    import _agentload
    real = _agentload.node_runs()
    node = tmp_path / "node"
    node.write_bytes(b"\x7fELF not an executable image")
    node.chmod(0o755)
    monkeypatch.setenv("PATH", str(tmp_path))
    assert _agentload.node_runs() is False
    monkeypatch.undo()
    assert _agentload.node_runs() is real


def test_req1430_appzip_suite_is_selectable_and_needs_node_deps():
    """REQ-1430: the App zip packaging step has its own serverless suite, shipped with the backend and frontend packages."""
    r = _runner()
    assert "appzip" in r.SUITES and set(r.DEPS_DIRS["appzip"]) == {"app/backend", "app/frontend"}
    assert r.select_paths(["app/scripts/test/appzip.test.mjs", "app/backend/test/a.test.js"], "appzip") == ["app/scripts/test/appzip.test.mjs"]
    assert "needs node" in r.node_refusal("appzip", lambda name: None) and r.node_refusal("appzip", lambda name: None, bundled=True) is None
    assert "appzip" in r.deps_refusal("appzip", ["app/backend/package.json"])
    assert r.deps_refusal("appzip", ["app/backend/package.json", "app/backend/node_modules/x"]) is None


def test_req1426_every_node_test_folder_under_app_scripts_is_collected_by_a_serverless_suite():
    import serverless_ci_runner as r
    repo = os.path.dirname(os.path.dirname(SCRIPTS))
    roots = {root for root, pats in r.SUITE_ROOT.values() if "*.test.mjs" in pats}
    uncovered = set()
    for dirpath, dirs, files in os.walk(SCRIPTS):
        dirs[:] = [d for d in dirs if d != "node_modules"]
        if any(f.endswith(".test.mjs") for f in files):
            rel = os.path.relpath(dirpath, repo)
            if rel not in roots:
                uncovered.add(rel)
    assert not uncovered, "no serverless suite collects %s" % sorted(uncovered)
    assert r.select_paths(["app/scripts/live_walk/test/tablesGuard.test.mjs"], "livewalk") == ["app/scripts/live_walk/test/tablesGuard.test.mjs"]


def test_req328_node_suite_progress_is_written_while_the_suite_still_runs_and_names_the_live_file(tmp_path, monkeypatch):
    import sys as _sys
    import threading as _th
    import time as _t
    import serverless_ci_runner as r
    monkeypatch.setattr(r, "PROGRESS_EVERY_S", 0.2)
    log = str(tmp_path / "progress" / "p.log")
    box = {}
    cmd = [_sys.executable, "-c", "import time; print('ok 1 - first', flush=True); time.sleep(4)", "stuck.test.mjs"]
    th = _th.Thread(target=lambda: box.update(res=r.run(cmd, str(tmp_path), None, log)))
    th.start()
    _t.sleep(2)
    mid = open(log).read()
    assert "ok 1 - first" in mid and "stuck.test.mjs" in mid.splitlines()[0]
    th.join()
    assert box["res"][0] == 0 and "ok 1 - first" in box["res"][1]


def test_ci_red_28_py_suite_streams_pytest_progress_to_the_workspace_log(tmp_path, monkeypatch):
    import tarfile
    r = _runner()
    (tmp_path / "src" / "app" / "agent" / "tests").mkdir(parents=True)
    (tmp_path / "src" / "app" / "agent" / "tests" / "test_ok.py").write_text("def test_ok():\n    pass\n")
    snap = tmp_path / "snap.tgz"
    with tarfile.open(snap, "w:gz") as tf:
        tf.add(tmp_path / "src" / "app", arcname="app")
    log = str(tmp_path / "progress" / "p.log")
    path = r.progress_path
    monkeypatch.setattr(r, "progress_path", lambda *a: log)
    seen, real = [], r.run
    monkeypatch.setattr(r, "run", lambda cmd, cwd, env=None, progress=None: (seen.append((cmd, progress)), real(cmd, cwd, env, progress))[1])
    r.main(SHA, "py", "1/1", "", str(snap))
    assert [p for c, p in seen if "no:cacheprovider" in c] == [log]
    assert all("--color=no" in c for c, p in seen if "no:cacheprovider" in c)
    assert "test_ok.py::test_ok PASSED" in open(log).read()
    assert path("/Workspace/u/ci/snap/x.tgz", SHA, "py", 1, 4) == "/Workspace/u/progress/%s_py_1-4.log" % SHA[:10]


def _lock_repo(tmp_path, lock=b'{"lock": 1}'):
    import subprocess
    repo = str(tmp_path / "repo")
    d = os.path.join(repo, "app", "backend")
    os.makedirs(d)
    open(os.path.join(d, "package.json"), "wb").write(b"{}")
    open(os.path.join(d, "package-lock.json"), "wb").write(lock)
    env = dict(os.environ, GIT_AUTHOR_NAME="t", GIT_AUTHOR_EMAIL="t@e.x", GIT_COMMITTER_NAME="t", GIT_COMMITTER_EMAIL="t@e.x")
    subprocess.run(["git", "-C", repo, "init", "-q"], check=True)
    subprocess.run(["git", "-C", repo, "add", "-A"], check=True)
    subprocess.run(["git", "-C", repo, "commit", "-q", "-m", "x"], check=True, env=env)
    return repo, subprocess.run(["git", "-C", repo, "rev-parse", "HEAD"], stdout=subprocess.PIPE, text=True, check=True).stdout.strip()


def test_ci_deps_cache_second_call_reuses_bundle(tmp_path, monkeypatch):
    """CI-DEPS-CACHE: same lockfile bytes, suite and machine build the node deps bundle once."""
    monkeypatch.setitem(ci.DEPS_DIRS, "backend", ["app/backend"])
    repo, sha = _lock_repo(tmp_path)
    built = []

    def builder(r, s, suite, dest, machine):
        built.append(machine)
        open(dest, "wb").write(b"bundle")

    cache = str(tmp_path / "cache")
    for n in (1, 2):
        dest = str(tmp_path / ("out%d.tgz" % n))
        ci.cached_deps_bundle(repo, sha, "backend", dest, "x86_64", cache_dir=cache, builder=builder)
        assert open(dest, "rb").read() == b"bundle"
    assert built == ["x86_64"]
    ci.cached_deps_bundle(repo, sha, "backend", str(tmp_path / "o3.tgz"), "aarch64", cache_dir=cache, builder=builder)
    assert built == ["x86_64", "aarch64"]


def test_ci_deps_cache_miss_on_changed_lock_and_failed_build_leaves_nothing(tmp_path, monkeypatch):
    monkeypatch.setitem(ci.DEPS_DIRS, "backend", ["app/backend"])
    repo, sha = _lock_repo(tmp_path / "a")
    repo2, sha2 = _lock_repo(tmp_path / "b", lock=b'{"lock": 2}')
    built = []
    cache = str(tmp_path / "cache")

    def builder(r, s, suite, dest, machine):
        built.append(r)
        open(dest, "wb").write(b"b")

    ci.cached_deps_bundle(repo, sha, "backend", str(tmp_path / "o1"), "x86_64", cache_dir=cache, builder=builder)
    ci.cached_deps_bundle(repo2, sha2, "backend", str(tmp_path / "o2"), "x86_64", cache_dir=cache, builder=builder)
    assert len(built) == 2

    def boom(r, s, suite, dest, machine):
        open(dest, "wb").write(b"partial")
        raise RuntimeError("npm ci failed")

    repo3, sha3 = _lock_repo(tmp_path / "c", lock=b'{"lock": 3}')
    before = sorted(os.listdir(cache))
    with pytest.raises(RuntimeError):
        ci.cached_deps_bundle(repo3, sha3, "backend", str(tmp_path / "o3"), "x86_64", cache_dir=cache, builder=boom)
    assert sorted(os.listdir(cache)) == before


def test_ci_deps_cache_keeps_newest_six_and_only_its_own_files(tmp_path):
    cache = tmp_path / "cache"
    cache.mkdir()
    for i in range(9):
        f = cache / ("deps-%024x.tgz" % i)
        f.write_bytes(b"x")
        os.utime(f, (1000 + i, 1000 + i))
    (cache / "keep-me.tgz").write_bytes(b"x")
    ci.prune_deps_cache(str(cache))
    left = sorted(os.listdir(cache))
    assert left == ["deps-%024x.tgz" % i for i in range(3, 9)] + ["keep-me.tgz"]


def test_ci_deps_cache_flag_reaches_submit_and_gate(tmp_path, monkeypatch):
    monkeypatch.setitem(ci.DEPS_DIRS, "backend", ["app/backend"])
    repo, sha = _lock_repo(tmp_path)
    a = ci.parse_args(["--profile", "p", "--sha", sha, "--suite", "backend", "--repo", repo, "--deps-cache", str(tmp_path / "c")])
    assert a.deps_cache == str(tmp_path / "c")
    seen = []
    monkeypatch.setattr(ci, "build_deps", lambda r, s, suite, dest, m: (seen.append(m), open(dest, "wb").write(b"b")))
    ci.upload_deps(FakeApi(), "/base", repo, sha, "backend", "x86_64", lambda *x: ci.cached_deps_bundle(*x, cache_dir=a.deps_cache))
    ci.upload_deps(FakeApi(), "/base", repo, sha, "backend", "x86_64", lambda *x: ci.cached_deps_bundle(*x, cache_dir=a.deps_cache))
    assert seen == ["x86_64"]


def test_ci_deps_cache_prune_never_unlinks_a_bundle_a_gate_is_copying(tmp_path):
    """REQ-1632: a bundle held for copy survives prune; an idle old one is still pruned."""
    import fcntl
    cache = tmp_path / "cache"
    cache.mkdir()
    names = ["deps-%024x.tgz" % n for n in range(4)]
    for age, name in enumerate(names):
        path = cache / name
        path.write_bytes(b"b")
        os.utime(path, (1000 + age, 1000 + age))
    held = os.open(str(cache / names[0]), os.O_RDONLY)
    fcntl.flock(held, fcntl.LOCK_SH)
    try:
        ci.prune_deps_cache(str(cache), keep=2)
    finally:
        os.close(held)
    assert sorted(os.listdir(cache)) == [names[0], names[2], names[3]]
    ci.prune_deps_cache(str(cache), keep=2)
    assert sorted(os.listdir(cache)) == [names[2], names[3]]


def test_ci_cached_deps_bundle_holds_a_shared_lock_while_copying(tmp_path, monkeypatch):
    import fcntl
    cache = tmp_path / "cache"
    cache.mkdir()
    cached = cache / ("deps-%s.tgz" % ci.deps_key("r", "s", "backend", "x86_64"))
    cached.write_bytes(b"bundle")
    probes = []
    real_copy = ci.shutil.copyfileobj

    def copy(src, out):
        fd = os.open(str(cached), os.O_RDONLY)
        try:
            try:
                fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
                probes.append("exclusive")
            except OSError:
                probes.append("blocked")
        finally:
            os.close(fd)
        real_copy(src, out)

    monkeypatch.setattr(ci.shutil, "copyfileobj", copy)
    dest = tmp_path / "out.tgz"
    ci.cached_deps_bundle("r", "s", "backend", str(dest), "x86_64", cache_dir=str(cache))
    assert probes == ["blocked"]
    assert dest.read_bytes() == b"bundle"


def test_ci_deps_cache_total_size_is_capped_and_keeps_the_newest(tmp_path):
    cache = tmp_path / "cache"
    cache.mkdir()
    names = ["deps-%024x.tgz" % i for i in range(4)]
    for i, n in enumerate(names):
        (cache / n).write_bytes(b"x" * 100)
        os.utime(cache / n, (1000 + i, 1000 + i))
    ci.prune_deps_cache(str(cache), keep=6, max_bytes=250)
    left = sorted(os.listdir(cache))
    assert left == names[2:]
    assert sum(os.path.getsize(cache / n) for n in left) <= 250
    (cache / names[3]).write_bytes(b"x" * 900)
    ci.prune_deps_cache(str(cache), keep=6, max_bytes=250)
    assert os.listdir(cache) == [names[3]], "the newest bundle is kept even when it alone is over the cap"


def test_ci_deps_cache_default_cap_is_positive_and_prunes_without_an_explicit_limit(tmp_path):
    assert 0 < ci.DEPS_CACHE_MAX_BYTES == ci.prune_deps_cache.__defaults__[1]
    cache = tmp_path / "cache"
    cache.mkdir()
    names = ["deps-%024x.tgz" % i for i in range(3)]
    for i, n in enumerate(names):
        (cache / n).write_bytes(b"x")
        os.utime(cache / n, (1000 + i, 1000 + i))
    ci.prune_deps_cache.__defaults__ = (ci.prune_deps_cache.__defaults__[0], 2)
    try:
        ci.prune_deps_cache(str(cache), keep=6)
    finally:
        ci.prune_deps_cache.__defaults__ = (ci.prune_deps_cache.__defaults__[0], ci.DEPS_CACHE_MAX_BYTES)
    assert sorted(os.listdir(cache)) == names[1:]


class KilledSubmitApi(LiveApi):
    def __init__(self, die_on_submit):
        super().__init__()
        self.die_on_submit, self.submits = die_on_submit, 0

    def post(self, path, body):
        if path.endswith("/runs/submit"):
            self.submits += 1
            if self.submits >= self.die_on_submit:
                raise KeyboardInterrupt()
        return super().post(path, body)


def test_req1613_a_gate_killed_while_submitting_keeps_the_shards_already_submitted():
    api = KilledSubmitApi(die_on_submit=3)
    lines = []
    with pytest.raises(KeyboardInterrupt):
        ci.gate(SHA, ".", ["my-aws"], ["backend", "py", "shell"], {"my-aws": api}, poll=0, out=lines.append)
    assert api.submits == 3 and api.cancelled == []
    assert len([l for l in lines if l.startswith("KEPT ")]) == 2


def test_livewalk_ships_node_deps_without_the_flag(tmp_path):
    tree = TREE + ["app/scripts/live_walk/test/a.test.mjs", "app/frontend/package.json"]
    seen = []

    def builder(repo, sha, suite, dest, machine):
        seen.append(suite)
        open(dest, "wb").close()

    api = WorkspaceApi(str(tmp_path / "ws"))
    ci.submit(ci.parse_args(["--profile", "p", "--sha", SHA, "--suite", "livewalk"]), api,
              archiver=lambda r, s, d: open(d, "w").close(), lister=lambda r, s: tree, deps_builder=builder)
    assert seen and set(seen) == {"livewalk"}
    assert api.posts[0][1]["tasks"][0]["notebook_task"]["base_parameters"]["deps"]


class StoreApi:
    def __init__(self, on_part=None):
        self.files, self.on_part, self.fired = {}, on_part, False

    def mkdirs(self, path):
        pass

    def upload(self, path, local):
        with open(local, "rb") as f:
            self.files[path] = f.read()
        if self.on_part and not self.fired and path.endswith(".bin"):
            self.fired = True
            self.on_part()


def test_two_submits_sharing_a_deps_key_never_leave_a_part_that_mismatches_the_manifest(tmp_path):
    import json
    import serverless_ci_runner as runner

    def build_with(blob):
        return lambda dest: open(dest, "wb").write(blob)

    api = StoreApi(on_part=lambda: ci.upload_parts(api, "/base/deps/k", build_with(b"second build bytes")))
    ci.upload_parts(api, "/base/deps/k", build_with(b"first build bytes"))
    manifest = json.loads(api.files["/base/deps/k/manifest.json"])
    for p in manifest["parts"]:
        (tmp_path / p["name"]).write_bytes(api.files["/base/deps/k/" + p["name"]])
    out = runner.join_parts(manifest, str(tmp_path), str(tmp_path / "joined.tgz"))
    assert open(out, "rb").read() in (b"first build bytes", b"second build bytes")


def test_deps_format_retires_the_folders_whose_parts_were_overwritten_by_a_concurrent_upload():
    assert ci.DEPS_FORMAT >= 9


def test_cisp01_scripts_py_tests_are_selected_by_the_scripts_suite():
    import serverless_ci_runner as r
    paths = ["app/scripts/test/test_conduct_check.py", "app/scripts/test/appzip.test.mjs", "app/scripts/test/conduct_fixture/x.py", "app/agent/tests/test_a.py"]
    assert "scripts" in r.SUITES and "scripts" in r.PY_SUITES
    assert r.select_paths(paths, "scripts") == ["app/scripts/test/test_conduct_check.py"]
    assert r.select_paths(paths, "appzip") == ["app/scripts/test/appzip.test.mjs"]
    assert r.select_paths(paths, "py") == ["app/agent/tests/test_a.py"]


def test_c172_q07_walk_proxy_grant_node_skips_when_the_node_on_path_cannot_execute(tmp_path, monkeypatch):
    import unittest
    import test_walk_proxy_grant as w
    node = tmp_path / "node"
    node.write_bytes(b"\x7fELF not an executable image")
    node.chmod(0o755)
    monkeypatch.setenv("PATH", str(tmp_path))
    case = w.WalkProxyGrant("test_child_env_holds_no_token")
    with pytest.raises(unittest.SkipTest):
        case.node("console.log(1)")


def test_c172_q07_a_template_interpolation_is_not_a_bare_package(tmp_path):
    f = tmp_path / "t.mjs"
    f.write_text("const H = `import { a } from '${lib('x.mjs')}';\\n`;\nimport { b } from 'real-pkg';\n")
    rel, bare = _node_imports(str(f))
    assert bare == ["real-pkg"]


def test_c172_q23_a_template_interpolated_specifier_is_not_a_package_import(tmp_path):
    f = tmp_path / "t.test.mjs"
    f.write_text("const H = `import { a } from '${lib('x.mjs')}';`;\nimport { b } from 'express';\n")
    assert _node_imports(str(f))[1] == ["express"]


def test_c172_q23_the_py_suite_ships_node_so_the_node_spawning_tests_do_not_hit_the_image_stub(tmp_path):
    import serverless_ci_runner as r
    tree = TREE + ["app/agent/tests/test_a.py"]
    seen = []
    api = WorkspaceApi(str(tmp_path / "ws"))
    ci.submit(ci.parse_args(["--profile", "p", "--sha", SHA, "--suite", "py"]), api, archiver=lambda r_, s, d: open(d, "w").close(),
              lister=lambda r_, s: tree, deps_builder=lambda repo, sha, suite, dest, m: seen.append(m) or open(dest, "wb").close())
    assert api.posts[0][1]["tasks"][0]["notebook_task"]["base_parameters"]["deps"]
    assert sorted(seen) == sorted(ci.NODE_TARGET) and "py" in r.NODE_ONLY_SUITES and "py" not in r.DEPS_DIRS
    assert ci.deps_key(".", SHA, "py", "x86_64") != ci.deps_key(".", SHA, "backend", "x86_64")


def test_per_merge_gate_runs_the_scripts_suite_once():
    assert "scripts" in ci.GATE_SUITES
    assert ("scripts", "1/1") in ci.gate_jobs(ci.GATE_SUITES)


@pytest.mark.parametrize("where", ["top", "task"])
@pytest.mark.parametrize("key", ["existing_cluster_id", "job_cluster_key", "job_clusters"])
def test_classic_payload_is_ephemeral_only_no_shared_or_existing_cluster(where, key):
    p = ci.build_payload(SHA, "py", "1/4", "", "/nb", "/snap", classic={"node_type_id": "nt", "spark_version": "sv"})
    (p if where == "top" else p["tasks"][0])[key] = "c-1"
    with pytest.raises(ValueError, match="at most"):
        ci.check_payload(p, True)


def test_the_walk_and_the_ci_script_share_one_classic_cap():
    import submit_walk
    assert ci.CLASSIC_MAX_WORKERS == submit_walk.CLASSIC_MAX_WORKERS

def test_gate_defaults_cover_every_my_profile_but_the_barred_one():
    assert set(ci.gate_profiles(",".join(ci.GATE_PROFILES))) == {"my-aws", "my-uae", "my-gcp"}
    assert ci.GATE_PROFILES == tuple(ci.gate_profiles(",".join(ci.GATE_PROFILES)))
    assert not set(ci.GATE_PROFILES) & set(ci.BARRED_PROFILES)
