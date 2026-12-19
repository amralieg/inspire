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


def test_a_node_suite_falls_back_to_py_when_node_or_npm_is_missing():
    """REQ-1460: runs on two profiles died FileNotFoundError 'npm' because only node was probed."""
    from serverless_ci_runner import suite_to_use
    both = {"node", "npm"}.__contains__
    assert suite_to_use("frontend", both) == "frontend"
    assert suite_to_use("frontend", {"node"}.__contains__) == "py"
    assert suite_to_use("shell", {"node"}.__contains__) == "py"
    assert suite_to_use("backend", {"node"}.__contains__) == "backend"
    assert suite_to_use("backend", (lambda b: False)) == "py"
    assert suite_to_use("py", (lambda b: False)) == "py"


def test_a_signal_death_also_drops_files_that_import_a_sibling_test_module_that_mentions_the_module(tmp_path):
    """REQ-1460, REQ-229: run 249786083838534 aborted collecting v197, which imports v145_lakebase_test (a sibling not in the run) that imports psycopg."""
    (tmp_path / "v145_pg_test.py").write_text("import psycopg\n")
    (tmp_path / "v197_a_test.py").write_text("import os\nfrom v145_pg_test import postgres\n")
    (tmp_path / "v198_b_test.py").write_text("from v197_a_test import x\n")
    (tmp_path / "v199_c_test.py").write_text("import os\n")
    sel = ["v197_a_test.py", "v198_b_test.py", "v199_c_test.py"]
    kept, dropped = ci.drop_mentioning(str(tmp_path), sel, "psycopg")
    assert kept == ["v199_c_test.py"] and dropped == ["v197_a_test.py", "v198_b_test.py"]


def test_archive_from_a_subfolder_still_snapshots_the_whole_repo(tmp_path):
    """REQ-1460, REQ-229: runs on my-aws got a 270-entry snapshot of app/scripts only (--repo defaults to '.'), so no tests existed: 'no test files selected'."""
    import subprocess
    import tarfile
    top = tmp_path / "r"
    (top / "sub").mkdir(parents=True)
    (top / "root.txt").write_text("x")
    (top / "sub" / "in.txt").write_text("y")
    git = ["git", "-C", str(top), "-c", "user.email=a@b.c", "-c", "user.name=n"]
    subprocess.run(git + ["init", "-q"], check=True)
    subprocess.run(git + ["add", "."], check=True)
    subprocess.run(git + ["commit", "-qm", "m"], check=True)
    sha = subprocess.run(git + ["rev-parse", "HEAD"], capture_output=True, text=True, check=True).stdout.strip()
    dest = tmp_path / "s.tgz"
    ci.archive(str(top / "sub"), sha, str(dest))
    with tarfile.open(dest) as tf:
        names = tf.getnames()
    assert "root.txt" in names and "sub/in.txt" in names


def test_a_bare_test_name_selects_its_test_file_in_every_suite(tmp_path):
    """REQ-1460, REQ-232, REQ-241: backend run 350322691759730 and frontend run 812171277099367 passed bare names (req178Grants, liveSideVersion.ui) that matched nothing."""
    from serverless_ci_runner import collect
    for rel in ("app/backend/test/req178Grants.test.js", "app/backend/test/req178GrantsMore.test.js",
                "app/frontend/test/ui/liveSideVersion.ui.test.mjs", "app/agent/tests/unit/rc2_fix_page_copy_test.py",
                "app/agent/tests/unit/test_req227_status_words.py"):
        p = tmp_path / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text("")
    assert collect(str(tmp_path), "backend", "req178Grants") == ["app/backend/test/req178Grants.test.js"]
    assert len(collect(str(tmp_path), "frontend", "liveSideVersion.ui")) == 1
    assert len(collect(str(tmp_path), "py", "rc2_fix_page_copy,req227_status_words")) == 2
def test_dropping_files_that_mention_a_module_stays_fast_on_a_large_test_folder(tmp_path):
    """REQ-1460, REQ-229: run 847021714287339 never reached the drop on the real 900-file folder (per-pair regexes took minutes)."""
    import time
    for k in range(600):
        (tmp_path / ("t%03d_test.py" % k)).write_text("import os\nfrom t%03d_test import x\n" % (k - 1 if k else 0))
    (tmp_path / "t000_test.py").write_text("import psycopg\n")
    sel = ["t%03d_test.py" % k for k in range(600)]
    start = time.time()
    kept, dropped = ci.drop_mentioning(str(tmp_path), sel, "psycopg")
    assert not kept and len(dropped) == 600
    assert time.time() - start < 10
