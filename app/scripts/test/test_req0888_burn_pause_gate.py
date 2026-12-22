import json
import os
import subprocess
import sys

SCRIPT = os.path.join(os.path.dirname(__file__), "..", "burn_pause_gate.py")


def run(tmp_path, report, *extra):
    f = tmp_path / "in.json"
    f.write_text(json.dumps(report))
    return subprocess.run([sys.executable, SCRIPT, "--beats", str(f), *extra], capture_output=True, text=True)


def test_a_high_burn_beat_that_pauses_no_named_builder_is_flagged(tmp_path):
    out = run(tmp_path, {"beats": [{"at": "10:00Z", "burn_per_hour": 20, "builders_paused": []},
                                   {"at": "11:00Z", "burn_per_hour": 20, "builders_paused": ["b3"]},
                                   {"at": "12:00Z", "burn_per_hour": 10, "builders_paused": []}]})
    assert out.returncode == 1
    assert "VIOLATION 10:00Z " in out.stdout
    assert "11:00Z" not in out.stdout and "12:00Z" not in out.stdout


def test_high_burn_with_a_named_pause_passes(tmp_path):
    out = run(tmp_path, {"beats": [{"at": "10:00Z", "burn_per_hour": 20, "builders_paused": ["b1"]}]})
    assert out.returncode == 0 and out.stdout == ""
