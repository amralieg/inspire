import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "scripts"))
import conduct_check as C

OK = {"name": "r", "status": "waiting", "relayed_to": "c", "at": "t", "cause": "c"}


def state_lines(tmp_path, reports):
    (tmp_path / "state.json").write_text(json.dumps({"reports": reports}))
    return C.gates(tmp_path)["coord_conduct_check"]


def event_lines(tmp_path, events, check=None):
    (tmp_path / "events.jsonl").write_text("\n".join(json.dumps(e) for e in events))
    (tmp_path / "conduct.json").write_text(json.dumps({"check": check or {}}))
    return C.gates(tmp_path)["conduct_check"]


def test_must_fail_REQ_1326_late_report_runs_through_the_entry(tmp_path):
    go = {"t": "2026-12-15T20:30Z", "kind": "go", "live": 11, "slots": 3}
    assert any("merge8-ci not reported" in v for v in event_lines(tmp_path, [go], {"late_report": ["merge8-ci"]}))
    ok = [go, {"t": "2026-12-15T20:32Z", "kind": "report", "id": "merge8-ci"}, {"t": "2026-12-15T20:32Z", "kind": "refill", "live": 14}]
    assert event_lines(tmp_path, ok, {"late_report": ["merge8-ci"]}) == ["watcher not live"]


def test_must_fail_REQ_1327_1328_1329_relays_run_through_the_entry(tmp_path):
    assert any("REQ-1327" in v for v in state_lines(tmp_path, [dict(OK, status="blocked", cause=None)]))
    assert any("REQ-1328" in v for v in state_lines(tmp_path, [dict(OK, relayed_to=None)]))
    assert any("REQ-1329" in v for v in state_lines(tmp_path, [dict(OK, at=None)]))
    assert not any(v.startswith(("REQ-1327", "REQ-1328", "REQ-1329")) for v in state_lines(tmp_path, [OK]))


def test_must_fail_REQ_1340_status_reply_is_one_line(tmp_path):
    assert "gov08: status reply has 2 lines, send one" in event_lines(tmp_path, [{"t": "2026-12-15T21:52Z", "kind": "reply", "id": "gov08", "text": "a\nb"}])
    assert not any("status reply" in v for v in event_lines(tmp_path, [{"t": "2026-12-15T21:52Z", "kind": "reply", "id": "gov08", "text": "a"}]))


def test_must_fail_REQ_1341_finished_builders_closed_and_14_live(tmp_path):
    refill = {"t": "2026-12-15T20:00Z", "kind": "refill", "live": 12, "builders": [{"id": "b1", "state": "DONE"}, {"id": "b2", "state": "BLOCKED"}]}
    found = event_lines(tmp_path, [refill], {"refill_short": 14})
    assert any("b1 is DONE" in v for v in found) and any("b2 is BLOCKED" in v for v in found) and any("left 12 live" in v for v in found)
