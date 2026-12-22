import os
import subprocess
import sys

SCRIPT = os.path.join(os.path.dirname(__file__), "..", "open_decision_relay_gate.py")


def run(tmp_path, text):
    f = tmp_path / "report.txt"
    f.write_text(text)
    return subprocess.run([sys.executable, SCRIPT, "--report", str(f)], capture_output=True, text=True)


def test_a_violating_relay_is_flagged_and_a_complete_one_is_kept(tmp_path):
    out = run(tmp_path, "ci4fix DONE f51bbc378; open decision\nci5 DONE f51bbc378; open decision on req608S4\n")
    assert out.returncode == 1
    assert "VIOLATION line 1 " in out.stdout
    assert "line 2" not in out.stdout


def test_a_complete_relay_passes(tmp_path):
    out = run(tmp_path, "ci4fix DONE f51bbc378; open decision on req608S4 F1\n")
    assert out.returncode == 0 and out.stdout == ""
