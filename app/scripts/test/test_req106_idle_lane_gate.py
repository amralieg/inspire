import json
import os
import subprocess
import sys

SCRIPT = os.path.join(os.path.dirname(__file__), "..", "idle_lane_gate.py")


def run(tmp_path, lanes):
    f = tmp_path / "lanes.json"
    f.write_text(json.dumps(lanes))
    return subprocess.run([sys.executable, SCRIPT, "--lanes", str(f)], capture_output=True, text=True)


def test_a_lane_idle_with_open_rows_is_flagged(tmp_path):
    out = run(tmp_path, [{"id": "lane-a", "state": "waiting", "idle_seconds": 900, "open_rows": 3},
                         {"id": "lane-b", "state": "working", "idle_seconds": 0, "open_rows": 3},
                         {"id": "lane-c", "state": "idle", "idle_seconds": 900, "open_rows": 0},
                         {"id": "lane-d", "state": "idle", "idle_seconds": 20, "open_rows": 2}])
    assert out.returncode == 1
    assert "VIOLATION lane-a " in out.stdout
    assert "lane-b" not in out.stdout and "lane-c" not in out.stdout and "lane-d" not in out.stdout


def test_busy_lanes_pass(tmp_path):
    out = run(tmp_path, [{"id": "lane-b", "state": "working", "idle_seconds": 0, "open_rows": 3}])
    assert out.returncode == 0 and out.stdout == ""
