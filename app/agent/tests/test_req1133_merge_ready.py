"""REQ-1133: a gate with every suite green prints one MERGE-READY line; a red gate never does."""
import test_serverless_ci as base

ci = base.ci


def _run(result):
    lines = []
    rc = ci.gate(base.SHA, ".", ["my-aws"], ["backend"], {"my-aws": base.GateApi(result)}, poll=0, out=lines.append)
    return rc, lines


def test_green_gate_ends_with_one_merge_ready_line_naming_sha_and_suites():
    rc, lines = _run("SUCCESS")
    assert rc == 0 and lines[-1] == "MERGE-READY sha=%s suites=backend" % base.SHA[:8] and sum(l.startswith("MERGE-READY") for l in lines) == 1


def test_red_gate_never_prints_merge_ready():
    rc, lines = _run("FAILED")
    assert rc == 1 and not any(l.startswith("MERGE-READY") for l in lines)
