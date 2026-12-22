"""REQ-1133: a gate with every suite green prints one MERGE-READY line; a red gate never does."""
import test_serverless_ci as base

ci = base.ci


def _run(result, monkeypatch):
    monkeypatch.setattr(ci, "preflight", lambda *a, **k: None)
    lines = []
    rc = ci.gate(base.SHA, ".", ["my-aws"], list(ci.GATE_SUITES), {"my-aws": base.GateApi(result)}, poll=0, out=lambda l: None, note=lines.append)
    return rc, lines


def test_green_gate_ends_with_one_merge_ready_line_naming_sha_and_suites(monkeypatch):
    rc, lines = _run("SUCCESS", monkeypatch)
    assert rc == 0 and lines[-1] == "MERGE-READY sha=%s suites=py,backend,shell,frontend" % base.SHA[:8] and sum(l.startswith("MERGE-READY") for l in lines) == 1


def test_red_gate_never_prints_merge_ready(monkeypatch):
    rc, lines = _run("FAILED", monkeypatch)
    assert rc == 1 and not any(l.startswith("MERGE-READY") for l in lines)
