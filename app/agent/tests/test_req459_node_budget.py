"""REQ-459: node suites end with a terminal result and per-test output inside the job timeout; gate callers ship node deps."""
import os
import sys

from test_serverless_ci import ci, SCRIPTS

sys.path.insert(0, SCRIPTS)
import serverless_ci_runner as runner  # noqa: E402


def test_run_kills_a_process_that_outlives_its_budget_and_keeps_the_partial_output(tmp_path):
    code, out = runner.run([sys.executable, "-u", "-c", "import time; print('test one ok'); time.sleep(60)"], str(tmp_path), None, 2)
    assert code == 124 and "test one ok" in out and "TIME BUDGET 2s" in out


def test_node_budget_leaves_the_margin_before_the_job_timeout():
    assert runner.node_budget(3000, 1000, now=1600) == 3000 - 600 - runner.NODE_MARGIN_S
    assert runner.node_budget(0, 0) is None


def test_job_payload_carries_its_timeout_as_the_runner_budget():
    p = ci.build_payload("a" * 40, "backend", "1/1", "", "/nb", "/snap", 1500)
    assert p["tasks"][0]["notebook_task"]["base_parameters"]["budget"] == "1500"


def test_gate_ships_node_deps_unless_told_not_to(monkeypatch):
    seen = []
    monkeypatch.setattr(ci, "gate", lambda *a, **k: seen.append(k["node_deps"]) or 0)
    monkeypatch.setattr(ci, "Cli", lambda p: object())
    ci.main_gate(["--sha", "a" * 40])
    ci.main_gate(["--sha", "a" * 40, "--no-node-deps"])
    assert seen == [True, False]
