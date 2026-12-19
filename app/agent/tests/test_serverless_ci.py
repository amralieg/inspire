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


def _load_runner():
    spec = importlib.util.spec_from_file_location("serverless_ci_runner", os.path.join(SCRIPTS, "serverless_ci_runner.py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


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


def test_node_suites_get_node_and_npm_provisioned_when_the_image_has_none(tmp_path, monkeypatch):
    """REQ-1471: the serverless image has no npm (FileNotFoundError npm); the runner must pip-install a node toolchain and put its bin dir on PATH."""
    runner = _load_runner()
    calls = []
    bindir = tmp_path / "bin"
    bindir.mkdir()
    for tool in ("node", "npm"):
        (bindir / tool).write_text("#!/bin/sh\n")
    monkeypatch.setattr(runner.shutil, "which", lambda name, path=None: None)
    monkeypatch.setattr(runner, "run", lambda cmd, cwd, env=None: (calls.append(cmd) or (0, str(bindir) + "\n")))
    env = runner.ensure_node({"PATH": "/usr/bin"})
    assert any("nodejs-wheel-binaries" in c for cmd in calls for c in cmd)
    assert env["PATH"].split(os.pathsep)[0] == str(bindir)


def test_node_already_on_the_image_is_left_alone(monkeypatch):
    runner = _load_runner()
    monkeypatch.setattr(runner.shutil, "which", lambda name, path=None: "/usr/bin/" + name)
    monkeypatch.setattr(runner, "run", lambda *a, **k: pytest.fail("must not install"))
    assert runner.ensure_node({"PATH": "/usr/bin"}) == {"PATH": "/usr/bin"}


def test_runner_has_no_bare_npm_call_outside_ensure_node():
    # REQ-1471 closing grep: every npm call goes through the env that ensure_node returns
    src = open(os.path.join(SCRIPTS, "serverless_ci_runner.py")).read()
    assert 'run(["npm", "ci", "--no-audit", "--no-fund"], cwd)' not in src
    assert "ensure_node(" in src


def test_failed_npm_ci_stops_the_run_and_surfaces_the_npm_error(tmp_path, monkeypatch):
    """REQ-1471: a failed `npm ci` must not fall through to node --test (which only reports a missing package); the error carries rc and npm's output."""
    runner = _load_runner()
    monkeypatch.setattr(runner, "run", lambda cmd, cwd, env=None: (1, "npm error code E403\nnpm error 403 Forbidden - GET registry"))
    with pytest.raises(RuntimeError) as e:
        runner.install_node_deps(str(tmp_path), {"PATH": "/usr/bin"})
    assert "npm ci rc=1" in str(e.value) and "E403" in str(e.value)


def test_successful_npm_ci_returns_quietly(tmp_path, monkeypatch):
    runner = _load_runner()
    monkeypatch.setattr(runner, "run", lambda cmd, cwd, env=None: (0, "added 300 packages"))
    runner.install_node_deps(str(tmp_path), {"PATH": "/usr/bin"})


def test_provisioned_node_runs_npm_through_npm_cli_js_not_the_wheel_bin_stub(tmp_path, monkeypatch):
    """REQ-1471: nodejs-wheel's bin/npm is a stub (`require('../lib/cli.js')`) that fails with MODULE_NOT_FOUND; npm must run as `node <npm-cli.js>`."""
    runner = _load_runner()
    pkg = tmp_path / "nodejs_wheel"
    cli = pkg / "lib" / "node_modules" / "npm" / "bin" / "npm-cli.js"
    cli.parent.mkdir(parents=True)
    cli.write_text("")
    (pkg / "bin").mkdir()
    for tool in ("node", "npm"):
        (pkg / "bin" / tool).write_text("")
    monkeypatch.setattr(runner.shutil, "which", lambda name, path=None: None)
    monkeypatch.setattr(runner, "run", lambda cmd, cwd, env=None: (0, str(pkg / "bin") + "\n"))
    env = runner.ensure_node({"PATH": "/usr/bin"})
    seen = []
    monkeypatch.setattr(runner, "run", lambda cmd, cwd, env=None: (seen.append(cmd) or (0, "ok")))
    runner.install_node_deps(str(tmp_path), env)
    assert seen[0][:2] == ["node", str(cli)] and seen[0][2] == "ci"


def test_npm_on_the_image_is_still_called_as_npm(tmp_path, monkeypatch):
    runner = _load_runner()
    seen = []
    monkeypatch.setattr(runner, "run", lambda cmd, cwd, env=None: (seen.append(cmd) or (0, "ok")))
    runner.install_node_deps(str(tmp_path), {"PATH": "/usr/bin"})
    assert seen[0][0] == "npm"


def test_provisioned_node_is_found_on_sys_path_when_the_import_probe_fails(tmp_path, monkeypatch, capsys):
    """REQ-1471: run 394315279956893 printed 'node not available' with no cause: the probe subprocess failed silently. Fall back to a sys.path scan and print the probe result."""
    runner = _load_runner()
    bindir = tmp_path / "nodejs_wheel" / "bin"
    bindir.mkdir(parents=True)
    (bindir / "node").write_text("")
    monkeypatch.setattr(runner.sys, "path", [str(tmp_path)] + list(runner.sys.path))
    monkeypatch.setattr(runner.shutil, "which", lambda name, path=None: None)
    monkeypatch.setattr(runner, "run", lambda cmd, cwd, env=None: (0, "") if "pip" in cmd else (1, "ModuleNotFoundError"))
    env = runner.ensure_node({"PATH": "/usr/bin"})
    assert env["PATH"].split(os.pathsep)[0] == str(bindir)
    assert "probe rc=1" in capsys.readouterr().out


def test_playwright_browser_is_installed_with_the_project_cli_after_npm_ci(tmp_path, monkeypatch):
    """REQ-1471: run 352072294513000 got node and npm ci working, then every browser test failed with 'browserType.launch: Executable doesn't exist'. npm ci does not download browsers."""
    runner = _load_runner()
    cli = tmp_path / "node_modules" / "playwright" / "cli.js"
    cli.parent.mkdir(parents=True)
    cli.write_text("")
    seen = []
    monkeypatch.setattr(runner, "run", lambda cmd, cwd, env=None: (seen.append((cmd, env)) or (0, "ok")))
    runner.install_playwright_browser(str(tmp_path), {"PATH": "/usr/bin"})
    cmd, env = seen[0]
    assert cmd == ["node", str(cli), "install", "chromium"]
    assert env["PLAYWRIGHT_BROWSERS_PATH"]


def test_playwright_browser_install_is_skipped_when_the_project_has_no_playwright(tmp_path, monkeypatch):
    runner = _load_runner()
    seen = []
    monkeypatch.setattr(runner, "run", lambda cmd, cwd, env=None: (seen.append(cmd) or (0, "ok")))
    runner.install_playwright_browser(str(tmp_path), {"PATH": "/usr/bin"})
    assert seen == []


def test_failed_playwright_browser_install_stops_the_run_with_the_error(tmp_path, monkeypatch):
    runner = _load_runner()
    cli = tmp_path / "node_modules" / "playwright" / "cli.js"
    cli.parent.mkdir(parents=True)
    cli.write_text("")
    monkeypatch.setattr(runner, "run", lambda cmd, cwd, env=None: (1, "Failed to download chromium: ENOTFOUND"))
    with pytest.raises(RuntimeError) as e:
        runner.install_playwright_browser(str(tmp_path), {"PATH": "/usr/bin"})
    assert "playwright install rc=1" in str(e.value) and "ENOTFOUND" in str(e.value)
