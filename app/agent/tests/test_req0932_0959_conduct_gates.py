import json
import pathlib
import sys
import tempfile

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import conduct_check as C


def gate(events, cfg=None):
    d = pathlib.Path(tempfile.mkdtemp())
    (d / "events.jsonl").write_text("\n".join(json.dumps(e) for e in events))
    (d / "conduct.json").write_text(json.dumps(cfg or {}))
    return [v for v in C.event_gate(d) if "watcher" not in v]


def test_req0932_0935_0936_0954_gate_flags_missing_builders_unmerged_lane_and_missed_deadline():
    ev = [{"t": "2026-12-14T10:00Z", "kind": "builders", "live": 4, "queued": 2}, {"t": "2026-12-14T10:05Z", "kind": "ci_clean", "id": "lane1"}]
    cfg = {"busy": 6, "merge_ci": True, "due": [["merge", "lane1", "2026-12-14T11:30Z"], ["blocker", "lane1", "2026-12-14T11:30Z"]]}
    assert len(gate(ev, cfg)) == 4
    ok = ev[1:] + [{"t": "2026-12-14T10:30Z", "kind": "builders", "live": 6, "queued": 2}, {"t": "2026-12-14T11:00Z", "kind": "merge", "id": "lane1"}]
    assert gate(ok, cfg) == ["blocker lane1 not done by 2026-12-14T11:30Z"]


def test_req0939_1003_sweep_unacted_through_event_gate():
    sweep = {"t": "2026-12-14T11:08Z", "kind": "sweep", "saw": [{"id": "b1", "state": "DONE"}, {"id": "b2", "state": "BLOCKED"}, {"id": "b3", "state": "RUN"}]}
    assert len(gate([sweep])) == 2
    assert gate([sweep, {"t": "2026-12-14T11:09Z", "kind": "close", "id": "b1"}, {"t": "2026-12-14T11:10Z", "kind": "act", "id": "b2"}]) == []


def test_req0959_ceiling_through_event_gate():
    ev = [{"t": "2026-12-14T13:02Z", "kind": "stop", "id": "b1", "reason": "ceiling"}, {"t": "2026-12-14T13:03Z", "kind": "refill", "live": 6, "ceiling": 6}]
    assert len(gate(ev)) == 2
    assert gate([{"t": "2026-12-14T13:03Z", "kind": "refill", "live": 5, "ceiling": 6}]) == []
