"""REQ-1281: the gate ends with one STATUS line giving pass and fail counts and the cause of each failed run."""
import test_serverless_ci as base

ci = base.ci


def _run(result):
    lines = []
    ci.gate(base.SHA, ".", ["my-aws"], ["backend"], {"my-aws": base.GateApi(result)}, poll=0, note=lines.append)
    return [l for l in lines if l.startswith("STATUS")]


def test_failed_run_is_named_with_its_cause_in_the_status_line():
    status = _run("FAILED")
    assert len(status) == 1 and status[0].startswith("STATUS passed=0 failed=1 causes=") and status[0].endswith("@my-aws:TERMINATED FAILED")


def test_green_gate_status_says_no_causes():
    assert _run("SUCCESS") == ["STATUS passed=1 failed=0 causes=none"]
