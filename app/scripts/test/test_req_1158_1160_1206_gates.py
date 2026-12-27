import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
import conduct_check as C  # noqa: E402


def events_gate(tmp_path, events, check=None):
    (tmp_path / "events.jsonl").write_text("".join(json.dumps(e) + "\n" for e in events))
    (tmp_path / "conduct.json").write_text(json.dumps({"check": check or {}}))
    return C.gates(tmp_path)["conduct_check"]


def test_must_fail_REQ_1158_one_viewport_walk_report_flagged_by_the_gate_entry(tmp_path):
    out = events_gate(tmp_path, [{"t": "2026-12-15T10:10Z", "kind": "walk_report", "id": "fixttfucw03b", "viewports": ["1440x900"]}])
    assert "fixttfucw03b: walked at 1440x900, owes 1280x800" in out
    out = events_gate(tmp_path, [{"t": "2026-12-15T10:10Z", "kind": "walk_report", "id": "fixttfucw03b", "viewports": ["1440x900", "1280x800"]}])
    assert not any("owes" in l for l in out)


def test_must_fail_REQ_1160_waiting_walk_never_resumed_flagged_by_the_gate_entry(tmp_path):
    waiting = {"t": "2026-12-15T10:10Z", "kind": "walk_waiting", "id": "walk634m"}
    out = events_gate(tmp_path, [waiting], {"waiting_walk_stalled": 10})
    assert "walk634m: waiting at 2026-12-15T10:10Z, no resume within 10 min" in out
    out = events_gate(tmp_path, [waiting, {"t": "2026-12-15T10:15Z", "kind": "walk_resume", "id": "walk634m"}], {"waiting_walk_stalled": 10})
    assert not any("walk634m" in l and "no resume" in l for l in out)


def test_must_fail_REQ_1206_relay_not_walked_flagged_by_the_gate_entry(tmp_path):
    head = "| ID | Date | Ask | State | x |\n"
    (tmp_path / "conduct.json").write_text(json.dumps({"today": "2026-12-20"}))
    (tmp_path / "ledger.md").write_text(head + "| REQ-1206 | 2026-12-15 | Relay walkf585 WAITING install (REQ-585/620 not walked) | BUILDING | In Progress |\n")
    flagged = C.gates(tmp_path)["walk_row_check"]
    assert "REQ-1206: walk-waiting-past-age" in flagged and "REQ-1206: walk-rows-not-walked" in flagged
    (tmp_path / "ledger.md").write_text(head + "| REQ-1206 | 2026-12-20 | Relay install (REQ-585/620 walked) | BUILDING | In Progress |\n")
    assert C.gates(tmp_path)["walk_row_check"] == []
