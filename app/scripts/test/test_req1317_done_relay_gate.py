import os
import subprocess
import sys

SCRIPT = os.path.join(os.path.dirname(__file__), "..", "done_relay_gate.py")


def run(tmp_path, report, *extra):
    f = tmp_path / "report.txt"
    f.write_text(report)
    return subprocess.run([sys.executable, SCRIPT, "--report", str(f), *extra], capture_output=True, text=True)


def test_a_done_relay_without_a_recorded_closed_session_is_flagged(tmp_path):
    rec = tmp_path / "recorded.txt"
    rec.write_text("walkdevJ\n")
    out = run(tmp_path, "walkdevJ DONE\nfixabc1 DONE", "--recorded", str(rec))
    assert out.returncode == 1
    assert "VIOLATION fixabc1 " in out.stdout and "walkdevJ" not in out.stdout


def test_recorded_done_relays_pass(tmp_path):
    rec = tmp_path / "recorded.txt"
    rec.write_text("walkdevJ\nfixabc1\n")
    out = run(tmp_path, "walkdevJ DONE\nfixabc1 DONE", "--recorded", str(rec))
    assert out.returncode == 0 and out.stdout == ""
