"""REQ-1456: serverless_ci.py submits a SHA-pinned serverless run (no cluster) through a fake CLI layer, no network."""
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
REAL_ENSURE_NODE_DEPS = ci.ensure_node_deps
REAL_ENSURE_BROWSER = ci.ensure_browser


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


@pytest.fixture(autouse=True)
def _no_real_node_deps(monkeypatch):
    """REQ-1528: node suites build node_modules with a real npm ci; these unit tests use a fake Databricks API and never run npm."""
    monkeypatch.setattr(ci, "ensure_node_deps", lambda args, api, base: base + "/node_deps/fake")
    monkeypatch.setattr(ci, "ensure_browser", lambda args, api, deps_dir: None)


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
    run_id = ci.submit(_args("--shard", "3/4"), api, archiver=lambda repo, sha, dest: uploads.append(sha) or open(dest, "wb").close())
    assert run_id == 4242 and uploads == [SHA] and [c for c in api.calls if c[0] == "upload"]
    path, body = api.posts[0]
    assert path == "/api/2.2/jobs/runs/submit" and body["tasks"][0]["notebook_task"]["base_parameters"]["shard"] == "3/4"
    assert "someone@example.com" in body["tasks"][0]["notebook_task"]["base_parameters"]["snapshot"]


def test_submit_skips_the_upload_when_the_sha_folder_exists():
    api = FakeApi(have_snapshot=True)
    ci.submit(_args(), api, archiver=lambda *a: pytest.fail("must not archive again"))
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
    ci.submit(_args("--classic-node-type", "n2-standard-4"), api, archiver=lambda r, s, d: open(d, "w").close())
    assert "new_cluster" in api.posts[0][1]["tasks"][0]


def test_node_suites_map_to_the_claude_md_section_3_commands_and_pick_the_arch_tarball():
    """REQ-1528 (fails at origin/dev, where backend, shell and frontend are refused): every node suite has the section 3 command and a
    node_modules tarball per architecture."""
    r = _runner()
    assert set(r.NODE_SUITES) == {"backend", "shell", "frontend"}
    assert r.node_test_command("backend", ["/w/app/backend/test/a.test.js"], "/w/app") == ["node", "--test", "backend/test/a.test.js"]
    assert r.node_test_command("shell", ["/w/s/test/a.test.mjs"], "/w/s") == ["node", "--test", "--test-timeout=120000", "test/a.test.mjs"]
    assert r.node_test_command("frontend", ["/w/f/test/ui/a.test.mjs"], "/w/f") == [
        "node", "--test", "--test-global-setup=test/ui/prebundle.mjs", "test/ui/a.test.mjs"]
    assert r.NODE_SUITES["shell"]["pre"] == ["build"]
    assert r.node_deps_name("app/backend", "aarch64") == "app_backend-arm64.tgz" and r.node_deps_name("app/frontend", "x86_64") == "app_frontend-x64.tgz"
    assert r.NODE_SUITES["frontend"]["deps"] == ["app/frontend", "app/backend"]  # the UI tests start the backend
    with pytest.raises(ValueError, match="unsupported machine"):
        r.node_deps_name("backend", "riscv64")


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


def test_node_suites_submit_with_the_node_deps_folder_and_cap_explicit_files_at_three():
    """REQ-1528: shell, frontend and backend create a run that carries the node_deps folder; --files may name at most 3 files."""
    tree = TREE + ["app/agent/agent/app_shell/web/test/a.test.mjs", "app/frontend/test/ui/a.test.mjs"]
    for suite in ("backend", "shell", "frontend"):
        api = FakeApi()
        ci.submit(ci.parse_args(["--profile", "p", "--sha", SHA, "--suite", suite]), api,
                  archiver=lambda r, s, d: open(d, "w").close(), lister=lambda repo, sha: tree)
        assert api.posts[0][1]["tasks"][0]["notebook_task"]["base_parameters"]["node_deps"].endswith("/node_deps/fake"), suite
    py = FakeApi()
    ci.submit(ci.parse_args(["--profile", "p", "--sha", SHA, "--suite", "py"]), py, archiver=lambda r, s, d: open(d, "w").close(), lister=lambda repo, sha: tree)
    assert py.posts[0][1]["tasks"][0]["notebook_task"]["base_parameters"]["node_deps"] == ""
    many = ["app/backend/test/t%d.test.js" % k for k in range(4)]
    api = FakeApi()
    with pytest.raises(ValueError, match="at most 3"):
        ci.submit(ci.parse_args(["--profile", "p", "--sha", SHA, "--suite", "backend", "--files", "t*"]), api,
                  archiver=lambda *a: pytest.fail("must not archive"), lister=lambda repo, sha: many)
    assert api.posts == []


def test_ensure_node_deps_builds_one_tarball_per_architecture_once_per_lockfile():
    """REQ-1528: the submitter builds node_modules for x64 and arm64 through the proxy, uploads them, and skips what exists."""
    built = []
    def builder(files, cpu, dest):
        built.append(cpu)
        open(dest, "w").close()
    reader = lambda repo, sha, path: path.encode()
    api = FakeApi()
    d = REAL_ENSURE_NODE_DEPS(ci.parse_args(["--profile", "p", "--sha", SHA, "--suite", "backend"]), api, "/base", reader=reader, builder=builder)
    assert sorted(built) == ["arm64", "x64"] and d.startswith("/base/node_deps/")
    assert sorted(c[1].rsplit("/", 1)[1] for c in api.calls if c[0] == "upload") == ["app_backend-arm64.tgz.000", "app_backend-x64.tgz.000"]
    fe = FakeApi()
    built.clear()
    REAL_ENSURE_NODE_DEPS(ci.parse_args(["--profile", "p", "--sha", SHA, "--suite", "frontend"]), fe, "/base", reader=reader, builder=builder)
    assert len(built) == 4 and len([c for c in fe.calls if c[0] == "upload"]) == 4  # frontend + backend folders, two architectures
    built.clear()
    REAL_ENSURE_NODE_DEPS(ci.parse_args(["--profile", "p", "--sha", SHA, "--suite", "backend"]), FakeApi(have_snapshot=True), "/base", reader=reader, builder=builder)
    assert built == []


def test_browser_suites_ship_a_chromium_tarball_per_architecture_and_the_runner_lays_out_playwrights_default_path(tmp_path):
    """REQ-1471: shell and frontend suites launch playwright's chromium, whose download host the job cannot reach: the submitter uploads the npm
    chromium package (once per pin) and the runner points PLAYWRIGHT_BROWSERS_PATH at a shim that execs it. backend needs no browser."""
    built = []
    def builder(cpu, dest):
        built.append(cpu)
        open(dest, "w").close()
    for suite, want in (("frontend", ["arm64", "x64"]), ("shell", ["arm64", "x64"]), ("backend", [])):
        built.clear()
        api = FakeApi()
        REAL_ENSURE_BROWSER(ci.parse_args(["--profile", "p", "--sha", SHA, "--suite", suite]), api, "/deps", builder=builder)
        assert sorted(built) == want
        assert len([c for c in api.calls if c[0] == "upload"]) == len(want)
    built.clear()
    REAL_ENSURE_BROWSER(ci.parse_args(["--profile", "p", "--sha", SHA, "--suite", "frontend"]), FakeApi(have_snapshot=True), "/deps", builder=builder)
    assert built == []
    r = _runner()
    assert r.browser_name("x86_64").startswith("browser-x64-") and r.browser_name("aarch64").startswith("browser-arm64-")
    assert r.NODE_SUITES["frontend"]["browser"] and r.NODE_SUITES["shell"]["browser"] and not r.NODE_SUITES["backend"].get("browser")


def test_an_empty_shard_is_refused_before_submit():
    with pytest.raises(ValueError, match="shard 3/3.*empty"):
        _runner().preflight("py", "3/3", TREE[3:], "")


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


def test_gate_submits_the_node_suites_instead_of_refusing_them():
    """REQ-1528 (supersedes REQ-1474's GitHub-CI-only FAIL for shell and frontend): all four suites are submitted and pass."""
    apis = {p: GateApi() for p in ("my-aws", "my-uae", "my-gcp")}
    rc, lines = _gate(apis)
    assert rc == 0 and [l.split()[:2] for l in lines] == [["PASS", "py"], ["PASS", "backend"], ["PASS", "shell"], ["PASS", "frontend"]]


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


def test_req1528_backend_shell_and_frontend_create_a_run():
    """REQ-1528: the suites REQ-1471 refused now create a run (must-fail at origin/dev: exit 2, no run)."""
    tree = TREE + ["app/backend/package.json", "app/frontend/test/ui/a.test.mjs", "app/agent/agent/app_shell/web/test/a.test.mjs"]
    for suite in ("backend", "frontend", "shell"):
        api = FakeApi()
        ci.submit(ci.parse_args(["--profile", "p", "--sha", SHA, "--suite", suite]), api,
                  archiver=lambda r, s, d: open(d, "w").close(), lister=lambda repo, sha: tree)
        assert api.posts, suite


def test_the_real_v140_implement_test_file_survives_the_psycopg_drop():
    """REQ-1475: the shipped v140_implement_test.py names psycopg only in a string; running the real drop on it must keep it."""
    unit = os.path.join(os.path.dirname(os.path.abspath(__file__)), "unit")
    kept, dropped = ci.drop_mentioning(unit, ["v140_implement_test.py"], "psycopg")
    assert kept == ["v140_implement_test.py"] and dropped == []


def test_counts_from_reads_the_node_spec_reporter_summary_with_colour_codes():
    """REQ-1528: a node suite's RESULT line must carry pass/fail counts, not {} (the spec reporter prints "ℹ pass 17" in colour)."""
    out = "\x1b[34mℹ tests 17\x1b[39m\n\x1b[34mℹ pass 17\x1b[39m\n\x1b[34mℹ fail 2\x1b[39m\n\x1b[34mℹ skipped 1\x1b[39m\n"
    assert _runner().counts_from(out) == {"node_pass": 17, "node_fail": 2, "node_skipped": 1}
    assert _runner().counts_from("# pass 3\n# fail 0\n") == {"node_pass": 3, "node_fail": 0}


def test_a_node_modules_tarball_over_the_import_cap_is_split_and_joined_byte_for_byte(tmp_path):
    """REQ-1528: a frontend node_modules tarball is 89 MB and the workspace import API refuses 50 MB; the parts must rejoin exactly."""
    data = os.urandom(2500)
    src = tmp_path / "nm.tgz"
    src.write_bytes(data)
    parts = ci.split_parts(str(src), size=1000)
    assert [os.path.basename(p) for p in parts] == ["nm.tgz.000", "nm.tgz.001", "nm.tgz.002"]
    joined = _runner().join_parts(str(src), str(tmp_path / "out.tgz"))
    assert open(joined, "rb").read() == data
    with pytest.raises(RuntimeError, match="no node_modules parts"):
        _runner().join_parts(str(tmp_path / "missing.tgz"), str(tmp_path / "x"))
