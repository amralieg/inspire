"""REQ-1136: the gate submits no runs when the projected run count exceeds the INSPIRE_CI_MAX_RUNS cap."""
import test_serverless_ci as base

ci = base.ci


def _run(env):
    lines, api = [], base.GateApi()
    rc = ci.gate(base.SHA, ".", ["my-aws"], ["py", "backend"], {"my-aws": api}, poll=0, out=lines.append, env=env)
    return rc, lines, api


def test_cap_below_projected_runs_refuses_before_any_submit():
    rc, lines, api = _run({"INSPIRE_CI_MAX_RUNS": "4"})
    assert rc == 1 and api.posts == [] and lines == ["spend guard: 5 runs exceed INSPIRE_CI_MAX_RUNS=4"]


def test_cap_at_or_above_projected_runs_and_no_cap_both_submit():
    for env in ({"INSPIRE_CI_MAX_RUNS": "5"}, {}):
        rc, lines, api = _run(env)
        assert rc == 0 and len(api.posts) == 5
