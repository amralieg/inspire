"""REQ-1275: the gate answers GO ACK as soon as its runs are submitted."""
import test_serverless_ci as base

ci = base.ci


def test_gate_prints_go_ack_naming_sha_and_run_count_before_any_result():
    lines = []
    ci.gate(base.SHA, ".", ["my-aws"], ["backend"], {"my-aws": base.GateApi()}, poll=0, out=lines.append)
    assert lines[0] == "GO-ACK sha=%s runs=1" % base.SHA[:8] and lines[1].startswith("PASS")


def test_no_wait_gate_acks_before_the_submitted_lines():
    lines = []
    ci.gate(base.SHA, ".", ["my-aws"], ["backend"], {"my-aws": base.GateApi()}, no_wait=True, out=lines.append)
    assert lines[0].startswith("GO-ACK") and lines[1].startswith("SUBMITTED")
