import json
import os
import subprocess
import sys

SCRIPT = os.path.join(os.path.dirname(__file__), "..", "builder_busy_gate.py")


def run(tmp_path, report, *extra):
    f = tmp_path / "in.json"
    f.write_text(json.dumps(report))
    return subprocess.run([sys.executable, SCRIPT, "--busy", str(f), *extra], capture_output=True, text=True)


def test_too_few_busy_builders_and_a_late_beat_are_flagged(tmp_path):
    out = run(tmp_path, {"target": 6, "builders": [{"id": "b%d" % i, "state": "busy" if i < 4 else "idle"} for i in range(6)],
                         "beat_posted_by": "10:20Z", "deadline": "10:15Z"})
    assert out.returncode == 1
    assert "VIOLATION busy_builders " in out.stdout and "VIOLATION beat " in out.stdout


def test_target_busy_and_beat_on_time_passes(tmp_path):
    out = run(tmp_path, {"target": 6, "builders": [{"id": "b%d" % i, "state": "busy"} for i in range(6)],
                         "beat_posted_by": "10:15Z", "deadline": "10:15Z"})
    assert out.returncode == 0 and out.stdout == ""
