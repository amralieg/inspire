import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "scripts"))
import conduct_check as C


def gate(tmp_path, events, cfg=None):
    (tmp_path / "events.jsonl").write_text("\n".join(json.dumps(e) for e in events))
    (tmp_path / "conduct.json").write_text(json.dumps(cfg or {}))
    return C.gates(tmp_path)["conduct_check"]


def test_must_fail_REQ_0940_rerun_queued_with_an_idle_host_runs_through_the_gate(tmp_path):
    ev = [{"t": "2026-12-14T11:00Z", "kind": "idle_host", "id": "my-uae"}, {"t": "2026-12-14T11:01Z", "kind": "rerun_queued", "id": "walk1280"}]
    assert any("REQ-0940" in v for v in gate(tmp_path, ev))
    assert not any("REQ-0940" in v for v in gate(tmp_path, ev + [{"t": "2026-12-14T11:02Z", "kind": "rerun_start", "id": "walk1280"}]))


def test_must_fail_REQ_0952_REQ_0958_REQ_1000_missed_due_items_run_through_the_gate(tmp_path):
    ev = [{"t": "2026-12-14T13:10Z", "kind": "status", "id": "REQ-425"}]
    cfg = {"due": [["status", "REQ-425", "2026-12-14T13:00Z"], ["status", "REQ-800", "2026-12-14T13:30Z"], ["status", "REQ-608", "2026-12-14T13:15Z"]]}
    out = gate(tmp_path, ev, cfg)
    assert "status REQ-425 not done by 2026-12-14T13:00Z" in out and "status REQ-800 not done by 2026-12-14T13:30Z" in out
    assert C.strike_line(ev, [tuple(d) for d in cfg["due"]]) == "strike: 3 of 3 due items missed"


def test_must_fail_REQ_1001_builder_count_under_six_with_work_queued_runs_through_the_gate(tmp_path):
    ev = [{"t": "2026-12-14T15:50Z", "kind": "builders", "live": 5, "queued": 2}]
    assert "2026-12-14T15:50Z: 5 builders live with 2 queued, want 6" in gate(tmp_path, ev, {"busy": 6})
    assert not any("builders live" in v for v in gate(tmp_path, [{"t": "2026-12-14T15:50Z", "kind": "builders", "live": 6, "queued": 2}], {"busy": 6}))


def test_must_fail_REQ_0991_REQ_1000_late_walk_owes_a_reason_and_an_opus_gate_failed_twice_builder(tmp_path):
    due = {"t": "2026-12-14T15:00Z", "kind": "walk_due", "id": "walk800b", "by": "2026-12-14T15:45Z"}
    assert len([v for v in gate(tmp_path, [due]) if "REQ-0991" in v]) == 2
    up = {"t": "2026-12-14T15:50Z", "kind": "create", "for": "walk800b", "model": "opus", "tag": "gate-failed-twice", "evidence": ["a", "b"]}
    late = {"t": "2026-12-14T15:50Z", "kind": "walk_late", "id": "walk800b", "why": "two walks failed"}
    assert not any("REQ-0991" in v for v in gate(tmp_path, [due, late, up]))
