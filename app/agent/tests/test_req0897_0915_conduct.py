import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "scripts"))
import conduct_check as C
import gov_gates as G


def found(tmp_path, events):
    (tmp_path / "events.jsonl").write_text("\n".join(json.dumps(e) for e in events))
    return C.gates(tmp_path)["conduct_check"]


def test_burn_beat_never_idles():
    assert G.burn_beat(32, 1)["action"] == "scout"
    assert G.burn_beat(16, 1)["action"] == "continue"
    assert G.burn_beat(10, 2)["rate"] == 5.0
    assert G.burn_beat(0, 0)["action"] == "continue"


def test_must_fail_REQ_0897_burn_over_cap_without_scout_runs_through_the_entry(tmp_path):
    over = {"t": "2026-12-14T01:30:00Z", "kind": "beat", "burn_per_h": 20, "paused": "b1", "haiku_share": 0.5}
    assert any(l.startswith("REQ-0897 ") for l in found(tmp_path, [over]))
    assert not any(l.startswith("REQ-0897 ") for l in found(tmp_path, [{**over, "scout": True}]))
    assert not any(l.startswith("REQ-0897 ") for l in found(tmp_path, [{**over, "burn_per_h": 16}]))


def test_must_fail_REQ_0915_selfwake_not_run_by_scout_runs_through_the_entry(tmp_path):
    sw = {"t": "2026-12-14T04:09:00Z", "kind": "selfwake", "agent": "opus"}
    assert any(l.startswith("REQ-0915 ") for l in found(tmp_path, [sw]))
    assert not any(l.startswith("REQ-0915 ") for l in found(tmp_path, [{**sw, "agent": "scout"}]))


def test_burn_cap_is_one_constant():
    assert G.BURN_CAP_PER_H == C.BURN_CAP_PER_H
    assert G.burn_beat.__defaults__ == (G.BURN_CAP_PER_H,)
