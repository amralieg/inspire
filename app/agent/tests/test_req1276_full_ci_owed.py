"""REQ-1276: a green gate over fewer than every suite owes full CI before a dev fast-forward and never prints MERGE-READY."""
import test_serverless_ci as base

ci = base.ci


def _run(suites):
    lines = []
    rc = ci.gate(base.SHA, ".", ["my-aws"], suites, {"my-aws": base.GateApi()}, poll=0, out=lambda l: None, note=lines.append)
    return rc, lines


def test_partial_green_gate_names_the_suites_still_owed():
    rc, lines = _run(["backend"])
    assert rc == 0 and lines[-1] == "FULL-CI-OWED sha=%s missing=py,shell,frontend" % base.SHA[:8] and not any(l.startswith("MERGE-READY") for l in lines)


def test_full_green_gate_prints_merge_ready_and_no_owed_line(monkeypatch):
    monkeypatch.setattr(ci, "preflight", lambda *a, **k: None)
    rc, lines = _run(list(ci.GATE_SUITES))
    assert rc == 0 and lines[-1].startswith("MERGE-READY") and not any(l.startswith("FULL-CI-OWED") for l in lines)
