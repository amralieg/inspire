import json
import subprocess
import sys
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[1] / "heartbeat_check.py"
GOOD = {"target": 14, "load_over_limit": False, "ready_briefs": 14, "active_coordinator": "C85",
        "builders": [{"id": f"b{i}", "state": "live"} for i in range(14)] + [{"id": "old", "state": "DONE", "archived": True}],
        "merge_ready": [{"id": "x", "green": True, "merged": True}], "crons": [{"id": "c1", "owner": "C85"}], "handover": {"received": True, "go_sent": True}}


def run(tmp_path, state):
    p = tmp_path / "s.json"
    p.write_text(json.dumps(state))
    return subprocess.run([sys.executable, str(SCRIPT), "--state", str(p)], capture_output=True, text=True)


def test_clean_beat_passes(tmp_path):
    assert run(tmp_path, GOOD).returncode == 0


def test_each_violation_is_flagged(tmp_path):
    cases = {
        "not archived": {"builders": GOOD["builders"] + [{"id": "z", "state": "DONE"}]},
        "not merged": {"merge_ready": [{"id": "g", "green": True, "merged": False}]},
        "under target": {"ready_briefs": 3},
        "still owned by C84": {"crons": [{"id": "c9", "owner": "C84"}]},
        "GO not sent": {"handover": {"received": True, "go_sent": False}},
        "live builders 10": {"builders": [{"id": f"b{i}", "state": "live"} for i in range(10)]},
    }
    for needle, patch in cases.items():
        r = run(tmp_path, {**GOOD, **patch})
        assert r.returncode == 1 and needle in r.stdout, needle


def test_load_over_limit_holds_refill(tmp_path):
    state = {**GOOD, "load_over_limit": True, "builders": [{"id": "b", "state": "live"}]}
    assert run(tmp_path, state).returncode == 0
