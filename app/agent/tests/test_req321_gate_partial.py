import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import test_serverless_ci as base

ci = base.ci
SHA = base.SHA


def _main(suites, result="SUCCESS"):
    lines = []
    apis = {p: base.GateApi(result) for p in ("my-aws", "my-uae", "my-gcp")}
    rc = ci.main_gate(["--sha", SHA, "--repo", "/nonexistent-repo", "--suites", suites], apis=apis, out=lines.append)
    return rc, lines


def test_a_gate_of_two_green_suites_is_partial_and_not_zero():
    rc, lines = _main("py,backend")
    assert rc == 3
    assert lines[-1].startswith("PARTIAL gate: 2 of 4") and "shell,frontend" in lines[-1]
    assert not any(l.startswith("GREEN") for l in lines)


def test_a_failed_suite_keeps_exit_one_and_no_partial_line():
    rc, lines = _main("backend", "FAILED")
    assert rc == 1 and not any(l.startswith(("PARTIAL", "GREEN")) for l in lines)
