import importlib.util
import json
from pathlib import Path

spec = importlib.util.spec_from_file_location("rc", Path(__file__).resolve().parents[3] / "scripts" / "refill_check.py")
rc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rc)

LIVE = [{"id": f"b{i}", "state": "RUNNING", "idle_s": 30} for i in range(14)]


def test_full_fleet_passes():
    assert rc.findings(LIVE) == []


def test_finished_idle_and_short_fleet_are_flagged(tmp_path):
    fleet = LIVE[:11] + [{"id": "x", "state": "DONE"}, {"id": "y", "state": "RUNNING", "idle_s": 810}]
    found = dict(rc.findings(fleet))
    assert "archive" in found["x"] and "810" in found["y"] and found["fleet"].startswith("11 live of 14")
    p = tmp_path / "s.json"
    p.write_text(json.dumps(fleet))
    assert rc.main([str(p)]) == 1
    p.write_text(json.dumps(LIVE))
    assert rc.main([str(p)]) == 0
