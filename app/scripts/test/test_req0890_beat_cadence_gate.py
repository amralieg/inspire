import json
import os
import subprocess
import sys

SCRIPT = os.path.join(os.path.dirname(__file__), "..", "beat_cadence_gate.py")


def run(tmp_path, report, *extra):
    f = tmp_path / "in.json"
    f.write_text(json.dumps(report))
    return subprocess.run([sys.executable, SCRIPT, "--beats", str(f), *extra], capture_output=True, text=True)


def test_a_gap_over_the_limit_and_a_stale_last_beat_are_flagged(tmp_path):
    out = run(tmp_path, {"beats": ["2026-12-14T00:00Z", "2026-12-14T00:20Z", "2026-12-14T01:00Z"]}, "--now", "2026-12-14T01:45Z")
    assert out.returncode == 1
    assert "VIOLATION 2026-12-14T00:20Z " in out.stdout and "VIOLATION 2026-12-14T01:00Z " in out.stdout
    assert "VIOLATION 2026-12-14T00:00Z " not in out.stdout


def test_beats_within_the_gap_pass(tmp_path):
    out = run(tmp_path, {"beats": ["2026-12-14T00:00Z", "2026-12-14T00:30Z"]}, "--now", "2026-12-14T00:50Z")
    assert out.returncode == 0 and out.stdout == ""
