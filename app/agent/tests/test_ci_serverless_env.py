import json
import os
import pytest
import re
import sys
from pathlib import Path

CI = Path(__file__).resolve().parents[1] / "ci" / "serverless"
sys.path.insert(0, str(CI))

import mkjob


def _job():
    return mkjob.build_job("/nb/suite_runner", "run", "/wd")


def test_environments_entry_equals_env_json():
    assert _job()["environments"] == [json.loads((CI / "env.json").read_text())]


def test_client_version_is_4():
    assert _job()["environments"][0]["spec"]["environment_version"] == "4"


def test_no_psycopg_binary_extra():
    deps = _job()["environments"][0]["spec"]["dependencies"]
    assert "psycopg[binary]" not in deps
    assert not any(d.startswith("psycopg[binary]") for d in deps)


def test_no_personal_paths_or_emails():
    for f in CI.iterdir():
        if f.is_file():
            t = f.read_text()
            assert "/Users/" not in t and "@databricks.com" not in t, f.name


import suite_lib


def test_nonzero_rc_makes_the_runner_raise():
    out = "FAILED a.py::t - boom\n1 failed, 3 passed in 1s\n"
    with pytest.raises(RuntimeError, match="rc=1 .*failed 1"):
        suite_lib.finish(1, out)
    assert "rc=0" in suite_lib.finish(0, "3 passed in 1s\n")


def test_the_raised_line_names_every_failed_and_error_id():
    out = ("FAILED a.py::t1 - boom\nERROR b.py::t2 - setup\n\x1b[31mFAILED\x1b[0m c.py::\x1b[1mt3\x1b[0m\n"
           "2 failed, 1 error, 3 passed in 1s\n")
    with pytest.raises(RuntimeError) as e:
        suite_lib.finish(1, out)
    assert "FAILED a.py::t1" in str(e.value)
    assert "ERROR b.py::t2" in str(e.value)
    assert "FAILED c.py::t3" in str(e.value)
    assert "boom" not in str(e.value)


def test_not_run_is_reported_apart_from_passed_and_skipped():
    out = "1 failed, 5 passed, 2 skipped, 4 deselected in 1s\n"
    c = suite_lib.counts(out)
    assert (c["passed"], c["skipped"], c["deselected"]) == (5, 2, 4)
    line = suite_lib.exit_line(1, out)
    assert "NOT RUN tier_env: 4" in line and "passed 5" in line and "skipped 2" in line
    assert "collected 12" in line


def test_tier_deselects_only_missing_capabilities(tmp_path):
    tier = tmp_path / "t.txt"
    tier.write_text("node\ta.py::x\nloopback\tb.py::y[1-2]\npy313\tc.py::z\n")
    assert suite_lib.tier_ids({"node": True, "loopback": False, "py313": False}, tier) == ["b.py::y[1-2]", "c.py::z"]
    args = suite_lib.pytest_args(["a.py::x"])
    assert args[args.index("--deselect") + 1] == "a.py::x" and args[-1] == "app/agent/tests"


def test_tier_file_ids_are_known_capabilities_and_unique():
    rows = [l.split("\t") for l in (CI / "tier_env.txt").read_text().splitlines()]
    assert rows and all(len(r) == 2 and r[0] in {"node", "py313", "loopback"} for r in rows)
    assert len({r[1] for r in rows}) == len(rows)


def test_auth_env_is_the_job_credentials():
    env = suite_lib.with_credentials({"A": "1"}, "https://h", "tok")
    assert env["DATABRICKS_HOST"] == "https://h" and env["DATABRICKS_TOKEN"] == "tok" and env["A"] == "1"
    with pytest.raises(RuntimeError):
        suite_lib.with_credentials({}, "https://h", "")


def test_broken_node_is_skipped_and_working_node_found(tmp_path):
    bad, good = tmp_path / "bad", tmp_path / "good"
    bad.mkdir(), good.mkdir()
    (bad / "node").write_bytes(b"\x7fELF-not-for-this-arch")
    (bad / "node").chmod(0o755)
    (good / "node").write_text("#!/bin/sh\necho v1\n")
    (good / "node").chmod(0o755)
    assert suite_lib.working_node(os.pathsep.join([str(bad), str(good)])) == str(good)
    assert suite_lib.working_node(str(bad)) is None


def test_runner_wires_auth_provide_tier_and_finish():
    src = (CI / "suite_runner.py").read_text()
    for needle in ("with_credentials", "provide(env)", "tier_ids(have)", "suite_lib.finish(rc"):
        assert needle in src
    assert "rc=%d" not in src


def test_loopback_needs_127_0_0_1_not_the_own_address(monkeypatch):
    monkeypatch.setattr(suite_lib, "working_node", lambda p: None)
    monkeypatch.setattr(suite_lib, "python313", lambda e: None)
    monkeypatch.setattr(suite_lib, "_own_address", lambda: "10.1.2.3")

    def fake(candidates=None):
        hosts = candidates if candidates is not None else (*suite_lib.HOST_CANDIDATES, "10.1.2.3")
        return "10.1.2.3" if "10.1.2.3" in hosts else None

    monkeypatch.setattr(suite_lib, "reachable_host", fake)
    env, have = suite_lib.provide({"PATH": ""})
    assert have["loopback"] is False and env["INSPIRE_TEST_HOST"] == "10.1.2.3"
    monkeypatch.setattr(suite_lib, "reachable_host", lambda c=None: "127.0.0.1")
    assert suite_lib.provide({"PATH": ""})[1]["loopback"] is True


def _unresolved(rows, root):
    bad = []
    for _, tid in rows:
        file, _, rest = tid.partition("::")
        name = rest.split("[")[0]
        path = root / file
        if not path.is_file() or not re.search(r"^(async )?def %s\(" % re.escape(name), path.read_text(), re.M):
            bad.append(tid)
    return bad


def _tier_rows():
    return [l.split("\t") for l in (CI / "tier_env.txt").read_text().splitlines()]


def test_every_tier_id_resolves_to_a_real_test():
    root = Path(__file__).resolve().parents[3]
    assert _unresolved(_tier_rows(), root) == []


def test_the_existence_check_catches_a_renamed_test_and_keeps_good_ids():
    root = Path(__file__).resolve().parents[3]
    good = _tier_rows()[0]
    file = good[1].partition("::")[0]
    bogus = [("node", file + "::test_no_such_test_exists"), ("node", "app/agent/tests/unit/no_such_file.py::test_x")]
    assert _unresolved(bogus, root) == [b[1] for b in bogus]
    assert _unresolved([good], root) == []


def test_job_has_three_parallel_shard_tasks_with_4h_timeout():
    job = mkjob.build_job("/nb/r", "run", "/wd")
    tasks = job["tasks"]
    assert [t["task_key"] for t in tasks] == ["shard0", "shard1", "shard2"]
    assert all(t["timeout_seconds"] == 14400 and "depends_on" not in t for t in tasks)
    params = [t["notebook_task"]["base_parameters"] for t in tasks]
    assert [p["shard"] for p in params] == ["0", "1", "2"] and all(p["shards"] == "3" and p["workdir"] == "/wd" for p in params)
    assert len(job["environments"]) == 1


def test_shards_cover_every_test_file_once_and_none_is_empty():
    root = Path(__file__).resolve().parents[3]
    parts = [suite_lib.shard_files(root, i, 3) for i in range(3)]
    flat = [f for p in parts for f in p]
    assert all(parts) and len(flat) == len(set(flat))
    assert flat and sorted(flat) == sorted(suite_lib.shard_files(root, 0, 1))
    assert "app/agent/tests/test_ci_serverless_env.py" in flat


def test_output_is_on_disk_before_the_process_ends(tmp_path):
    import threading
    import time
    out = tmp_path / "o.txt"
    seen = []
    code = "import time;print('first',flush=True);time.sleep(1.5);print('last')"
    t = threading.Thread(target=lambda: seen.append(suite_lib.stream([sys.executable, "-c", code], out)))
    t.start()
    time.sleep(0.8)
    early = out.read_text()
    t.join()
    assert early == "first\n" and seen[0] == (0, "first\nlast\n")


def test_pytest_args_take_only_the_shard_files():
    args = suite_lib.pytest_args([], ["a_test.py"])
    assert args[-1] == "a_test.py" and "app/agent/tests" not in args


def test_capability_map_is_printed_sorted():
    assert suite_lib.capability_line({"node": True, "loopback": False}) == "capabilities: loopback=False, node=True"


def test_source_without_git_gets_an_index_so_git_ls_files_works(tmp_path):
    import subprocess
    (tmp_path / "a.py").write_text("x = 1\n")
    suite_lib.with_git_index(tmp_path)
    listed = subprocess.run(["git", "-C", str(tmp_path), "ls-files"], capture_output=True, text=True, check=True).stdout.split()
    assert listed == ["a.py"]
    suite_lib.with_git_index(tmp_path)


def test_a_source_without_git_on_the_path_still_runs(tmp_path, monkeypatch):
    monkeypatch.setenv("PATH", str(tmp_path / "nobin"))
    assert suite_lib.with_git_index(tmp_path) == tmp_path
