import json
import os
import pytest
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
    for needle in ("with_credentials", "provide(env)", "tier_ids(have)", "suite_lib.finish(p.returncode"):
        assert needle in src
    assert "rc=%d" not in src
