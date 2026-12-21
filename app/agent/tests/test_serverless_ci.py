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


def test_node_suites_are_not_refused_and_install_node_and_packages_inside_the_job_only():
    # REQ-1530: shell, frontend and backend run on serverless; node comes from a wheel, npm ci and chromium run inside the job
    r = _runner()
    assert not hasattr(r, "node_refusal") and not hasattr(r, "deps_refusal")
    assert set(r.NODE_SUITES) == {"backend", "frontend", "shell"} and r.NODE_DEPS == ["nodejs-wheel-binaries"]
    back = r.node_commands("backend", ["app/backend/test/a.test.js"])
    assert [c[1][:2] for c in back[:2]] == [["npm", "ci"], ["npm", "ci"]] and back[-1] == ("app", ["node", "--test", "backend/test/a.test.js"])
    front = r.node_commands("frontend", ["app/frontend/test/ui/x.ui.test.mjs", "app/frontend/test/y.test.mjs"])
    assert ["npx", "playwright", "install", "chromium"] in [c[1] for c in front]
    assert "--test-global-setup=test/ui/prebundle.mjs" in front[-1][1] and front[-1][0] == "app/frontend" and "test/ui/x.ui.test.mjs" in front[-1][1]
    assert "--test-global-setup=test/ui/prebundle.mjs" not in r.node_commands("frontend", ["app/frontend/test/y.test.mjs"])[-1][1]
    shell = r.node_commands("shell", ["app/agent/agent/app_shell/web/test/z.test.mjs"])
    assert ["npm", "run", "-s", "build"] in [c[1] for c in shell] and shell[-1][1][-1] == "test/z.test.mjs"
    env = r.node_env({"PATH": "/usr/bin"}, "/w/bin", "/w")
    assert env["PATH"].startswith("/w/bin") and env["PLAYWRIGHT_BROWSERS_PATH"].startswith("/w") and env["npm_config_cache"].startswith("/w")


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


def test_node_suites_submit_a_serverless_run_with_node_wheel_deps_only():
    """REQ-1530 (was REQ-1471 class d): shell and frontend are no longer refused; they submit, and the job environment carries the node wheel, not the py deps."""
    for suite in ("shell", "frontend", "backend"):
        api = FakeApi()
        ci.submit(ci.parse_args(["--profile", "p", "--sha", SHA, "--suite", suite]), api,
                  archiver=lambda r, s, d: open(d, "w").close(),
                  lister=lambda repo, sha: ["app/backend/test/a.test.js", "app/backend/package.json", "app/frontend/test/ui/b.ui.test.mjs",
                                            "app/agent/agent/app_shell/web/test/c.test.mjs"])
        body = api.posts[0][1]
        assert body["environments"][0]["spec"]["dependencies"] == ["nodejs-wheel-binaries"] and "new_cluster" not in body["tasks"][0]
    api = FakeApi()
    ci.submit(ci.parse_args(["--profile", "p", "--sha", SHA, "--suite", "py"]), api, archiver=lambda r, s, d: open(d, "w").close(), lister=lambda repo, sha: TREE)
    assert "pytest" in api.posts[0][1]["environments"][0]["spec"]["dependencies"]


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


def test_gate_runs_every_suite_including_shell_and_frontend():
    """REQ-1530: the gate no longer reports shell and frontend as refused; all four suites submit and pass."""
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


def test_backend_with_declared_packages_is_submitted_and_installed_in_the_job():
    """REQ-1530 (was REQ-1471): app/backend declares packages; the job runs npm ci for them, so the submit goes through."""
    tree = TREE + ["app/backend/package.json"]
    api = FakeApi()
    ci.submit(ci.parse_args(["--profile", "p", "--sha", SHA, "--suite", "backend"]), api,
              archiver=lambda r, s, d: open(d, "w").close(), lister=lambda repo, sha: tree)
    assert api.posts and ("npm", "ci") == tuple(_runner().node_commands("backend", ["app/backend/test/a.test.js"])[0][1][:2])


def test_req1471_missing_files_still_refuse_before_submit_for_node_suites():
    """REQ-1471 guard kept under REQ-1530: a --files filter that matches nothing never creates a run (must-fail); a match submits (must-keep)."""
    for suite in ("shell", "frontend", "backend"):
        api = FakeApi()
        with pytest.raises(ValueError, match="no test files match"):
            ci.submit(ci.parse_args(["--profile", "p", "--sha", SHA, "--suite", suite, "--files", "nope*"]), api,
                      archiver=lambda *a: pytest.fail("must not archive"), lister=lambda repo, sha: TREE)
        assert api.posts == [] and api.calls == []
    api = FakeApi()
    ci.submit(ci.parse_args(["--profile", "p", "--sha", SHA, "--suite", "backend"]), api,
              archiver=lambda r, s, d: open(d, "w").close(), lister=lambda repo, sha: TREE)
    assert api.posts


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


def test_node_shims_run_npm_and_npx_through_the_wheels_node(tmp_path, monkeypatch):
    """REQ-1530: the wheel's bin/npm died 'Cannot find module ../lib/cli.js' (runs 739434166212954); the shims call npm-cli.js with the wheel's node."""
    import sys
    import types
    wheel = tmp_path / "nodejs_wheel"
    for rel in ("bin/node", "lib/node_modules/npm/bin/npm-cli.js", "lib/node_modules/npm/bin/npx-cli.js"):
        (wheel / rel).parent.mkdir(parents=True, exist_ok=True)
        (wheel / rel).write_text("")
    mod = types.ModuleType("nodejs_wheel")
    mod.__file__ = str(wheel / "__init__.py")
    monkeypatch.setitem(sys.modules, "nodejs_wheel", mod)
    shims = tmp_path / "shims"
    shims.mkdir()
    r = _runner()
    assert r.node_bin_dir(str(shims)) == str(shims)
    assert "npm-cli.js" in (shims / "npm").read_text() and "npx-cli.js" in (shims / "npx").read_text() and str(wheel / "bin" / "node") in (shims / "npm").read_text()
    assert os.access(shims / "npm", os.X_OK) and (shims / "node").exists()
    (wheel / "lib/node_modules/npm/bin/npm-cli.js").unlink()
    assert r.node_bin_dir(str(tmp_path / "other")) is None  # an incomplete wheel is reported, not half-shimmed


PLAYWRIGHT_DEPS_OUT = """Installing dependencies...
Switching to root user to install dependencies...
Executing: apt-get install -y --no-install-recommends libasound2t64 libatk1.0-0t64 libnss3 fonts-noto-core"""
PACKAGES = """Package: libatk1.0-0t64
Depends: libc6 (>= 2.17), libglib2.0-0t64 (>= 2.60), libatk-x | libatk-y
Filename: pool/main/a/atk1.0/libatk1.0-0t64_2.52_arm64.deb

Package: libatk-x
Depends: libc6
Filename: pool/main/a/atk1.0/libatk-x_1_arm64.deb

Package: libnss3
Depends: libc6
Filename: pool/main/n/nss/libnss3_3_arm64.deb

Package: libasound2t64
Filename: pool/main/a/alsa/libasound2t64_1_arm64.deb

Package: libc6
Filename: pool/main/g/glibc/libc6_1_arm64.deb

Package: libglib2.0-0t64
Filename: pool/main/g/glib/libglib_1_arm64.deb
"""


def test_chromium_system_libs_are_resolved_from_playwrights_list_minus_what_the_image_has():
    """REQ-1530: shell and UI runs died 'libatk-1.0.so.0: cannot open shared object file'; the job fetches the missing .debs itself (no root)."""
    r = _runner()
    wanted = r.parse_install_deps(PLAYWRIGHT_DEPS_OUT)
    assert wanted == ["libasound2t64", "libatk1.0-0t64", "libnss3", "fonts-noto-core"]
    assert r.parse_install_deps("nothing here") == []
    index = r.parse_packages(PACKAGES)
    assert index["libatk1.0-0t64"] == ("pool/main/a/atk1.0/libatk1.0-0t64_2.52_arm64.deb", ["libc6", "libglib2.0-0t64", "libatk-x"])
    got = r.missing_closure(wanted, index, installed={"libc6", "libnss3", "libasound2t64"})
    assert got == ["libatk-x", "libatk1.0-0t64", "libglib2.0-0t64"]  # installed ones and unknown names (fonts-noto-core) are skipped
