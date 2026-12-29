"""REQ-1566: the run-end AI log report counts unsuccessful requests, never more than the requests it names."""
from v120_artifacts_support import make_inspire
from v130_ailogs_test import _ailog_row


def test_run_end_report_counts_failed_requests_not_failed_rows(agent_ns, monkeypatch):
    rec = agent_ns["AILogRecorder"]()
    monkeypatch.setitem(agent_ns, "AILOG_RECORDER", rec)
    rec.attach(1, lambda row: None)
    base = dict(_ailog_row(agent_ns, "x"))
    for i in range(4):
        rec.record(dict(base, ailogs_id=f"f{i}", request_id=f"r{i}", attempt=1, status="failed"))
        rec.record(dict(base, ailogs_id=f"e{i}", request_id=f"r{i}", attempt=2, status="exhausted"))
    rec.record(dict(base, ailogs_id="ok", request_id="r9", attempt=1, status="success"))
    obj = make_inspire(agent_ns, session_id=1566)
    report = obj._close_ailogs()
    assert report["non_success"] == 8 and report["requests"] == 5
    line = obj.logger.matching("[AILOGS CHECK]")[-1][1]
    assert "5 requests, 4 not successful" in line, line
