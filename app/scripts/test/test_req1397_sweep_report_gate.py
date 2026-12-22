import json
import os
import subprocess
import sys

SCRIPT = os.path.join(os.path.dirname(__file__), "..", "sweep_report_gate.py")


def run(tmp_path, report, *extra):
    f = tmp_path / "sweep.json"
    f.write_text(json.dumps(report))
    return subprocess.run([sys.executable, SCRIPT, "--sweep", str(f), *extra], capture_output=True, text=True)


def test_an_idle_open_session_and_a_dispatch_without_a_brief_are_flagged(tmp_path):
    out = run(tmp_path, {"sessions": [{"id": "walkstartsync4", "idle_minutes": 50, "closed": False},
                                      {"id": "walkstart8", "idle_minutes": 50, "closed": True},
                                      {"id": "walk070k", "idle_minutes": 5, "closed": False}],
                         "dispatched": [{"session": "walkaud03d", "brief": ""}, {"session": "walk445k", "brief": "B-12"}]})
    assert out.returncode == 1
    assert "VIOLATION walkstartsync4 " in out.stdout and "VIOLATION walkaud03d " in out.stdout
    assert "walkstart8" not in out.stdout and "walk070k" not in out.stdout and "walk445k" not in out.stdout


def test_a_clean_sweep_passes(tmp_path):
    out = run(tmp_path, {"sessions": [{"id": "a", "idle_minutes": 50, "closed": True}],
                         "dispatched": [{"session": "b", "brief": "B-1"}]})
    assert out.returncode == 0 and out.stdout == ""
