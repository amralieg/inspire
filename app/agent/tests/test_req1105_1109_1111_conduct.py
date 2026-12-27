import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import conduct_check as C


def test_gate_entry_flags_unread_walk_late_go_orders_and_off_runner_walks(tmp_path):
    ev = [{"t": "2026-12-15T00:00Z", "kind": "walk_run", "id": "walk506b", "state": "FAILED"},
          {"t": "2026-12-15T00:01Z", "kind": "walk_run", "id": "walk616f", "state": "SUCCESS", "noeffect": True},
          {"t": "2026-12-15T00:02Z", "kind": "go", "orders": [{"action": "relaunch", "done_t": "2026-12-15T00:09Z"}, {"action": "close"}]},
          {"t": "2026-12-15T00:03Z", "kind": "eta", "features_on_dev": 1},
          {"t": "2026-12-15T00:04Z", "kind": "blocked", "id": "walk506d", "runner": "arclet"}]
    (tmp_path / "events.jsonl").write_text("\n".join(json.dumps(x) for x in ev))
    out = C.gates(tmp_path)["conduct_check"]
    for want in ("REQ-1105 walk walk506b: FAILED with no follow-up walk", "REQ-1105 walk walk616f: noeffect SUCCESS with no follow-up walk",
                 "REQ-1109 go at 2026-12-15T00:02Z: relaunch not done within 5 min", "REQ-1109 go at 2026-12-15T00:02Z: close not done within 5 min",
                 "REQ-1109 ETA claimed with 1 of 4 features on dev", "REQ-1111 walk walk506d ran on arclet, not the serverless walk runner"):
        assert want in out


def test_followed_up_on_time_on_serverless_passes(tmp_path):
    ev = [{"t": "2026-12-15T00:00Z", "kind": "walk_run", "id": "walk506b", "state": "FAILED"}, {"t": "2026-12-15T00:05Z", "kind": "followup", "id": "walk506b"},
          {"t": "2026-12-15T00:02Z", "kind": "go", "orders": [{"action": "relaunch", "done_t": "2026-12-15T00:06Z"}]},
          {"t": "2026-12-15T00:03Z", "kind": "eta", "features_on_dev": 4}, {"t": "2026-12-15T00:04Z", "kind": "walk", "id": "walk506e", "runner": "serverless"}]
    (tmp_path / "events.jsonl").write_text("\n".join(json.dumps(x) for x in ev))
    assert not [l for l in C.gates(tmp_path)["conduct_check"] if "REQ-1105" in l or "REQ-1109" in l or "REQ-1111" in l]
