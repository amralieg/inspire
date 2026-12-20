"""REQ-1474 / REQ-1471 guards: the CI planner cuts per-merge fan-out; node and browser suites stay on GitHub jobs."""
import importlib.util
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[3]
spec = importlib.util.spec_from_file_location("ci_plan", ROOT / ".github/scripts/ci_plan.py")
ci_plan = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ci_plan)
CI = (ROOT / ".github/workflows/ci.yml").read_text()


def jobs_for(out):
    n = sum(out[s] == "true" for s in ("backend", "installer"))
    for s, k in (("frontend", "frontend"), ("frontend_unit", "frontend_unit"), ("shell", "shell")):
        n += len(eval(out[k + "_shards"])) if out[s] == "true" else 0
    n += int(out["python_count"]) if out["python"] == "true" else 0
    return n + 3  # plan, checks, gate


def test_scratch_dispatch_stays_under_concurrent_job_cap():
    out = ci_plan.plan("workflow_dispatch", "refs/heads/scratch/c98_x", "false", ["app/backend/a.js", "app/agent/a.py", "app/agent/agent/app_shell/web/x.ts"])
    assert out["full"] == "false"
    assert jobs_for(out) <= 20


def test_scratch_python_only_change_skips_node_suites():
    out = ci_plan.plan("workflow_dispatch", "refs/heads/scratch/c98_x", "false", ["app/agent/agent/foo.py"])
    assert (out["python"], out["backend"], out["frontend"], out["shell"]) == ("true", "false", "false", "false")


def test_dev_push_and_full_input_run_everything():
    for ev, ref, full in (("push", "refs/heads/dev", "false"), ("workflow_dispatch", "refs/heads/scratch/c98_x", "true")):
        out = ci_plan.plan(ev, ref, full, ["README.md"])
        assert out["full"] == "true" and all(out[s] == "true" for s in ci_plan.SUITES)
        assert len(eval(out["python_shards"])) == 10 and len(eval(out["frontend_shards"])) == 4


def test_unknown_path_and_workflow_change_run_everything():
    for p in ("somewhere/new.txt", ".github/workflows/ci.yml"):
        out = ci_plan.plan("pull_request", "refs/pull/1/merge", "false", [p])
        assert all(out[s] == "true" for s in ci_plan.SUITES)


def test_docs_only_change_runs_no_suite():
    out = ci_plan.plan("workflow_dispatch", "refs/heads/scratch/c98_x", "false", ["walks/c1.md", "README.md"])
    assert not any(out[s] == "true" for s in ci_plan.SUITES)


def test_workflow_uses_planner_and_gate_requires_it():
    assert "ci_plan.py" in CI and "fromJSON(needs.plan.outputs.frontend_shards)" in CI
    assert re.search(r"needs: \[plan, backend, frontend, frontend-unit, app-shell-web, python-unit, installer, checks\]", CI)


def test_node_and_browser_suites_are_github_jobs_not_serverless():
    """REQ-1471: serverless has no npm or playwright; the proof for these suites is the GitHub job that runs them."""
    for needle in ("backend/test/*.test.js", "test/ui/*.test.mjs", "'test/*.test.mjs'", "npm ci", "playwright"):
        assert needle in CI
    assert "databricks" not in CI.lower().replace("databricks-sdk", "")
