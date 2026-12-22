import os
import subprocess
import sys

SCRIPT = os.path.join(os.path.dirname(__file__), "..", "relay_report_check.py")


def run(tmp_path, text):
    f = tmp_path / "r.txt"
    f.write_text(text)
    return subprocess.run([sys.executable, SCRIPT, "--report", str(f)], capture_output=True, text=True)


def test_each_relay_gate_is_reached_and_a_clean_report_passes(tmp_path):
    bad = run(tmp_path, "w BLOCKER: x\nb DONE: open decision here\nc DONE unproven R03\n")
    assert bad.returncode == 1
    for g in ("blocker_relay_gate", "open_decision_relay_gate", "unproven_walk_relay_gate"):
        assert "VIOLATION " + g in bad.stdout
    ok = run(tmp_path, "all fine\n")
    assert ok.returncode == 0 and ok.stdout == ""
