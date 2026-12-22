import os
import subprocess
import sys

SCRIPT = os.path.join(os.path.dirname(__file__), "..", "waiting_walk_gate.py")


def run(tmp_path, report, *extra):
    f = tmp_path / "report.txt"
    f.write_text(report)
    return subprocess.run([sys.executable, SCRIPT, "--report", str(f), *extra], capture_output=True, text=True)


def test_a_waiting_walk_reported_pass_is_flagged(tmp_path):
    out = run(tmp_path, "walkaud03c WAITING install run; wizard PASS")
    assert out.returncode == 1
    assert "VIOLATION line 1 " in out.stdout


def test_a_superseded_row_without_a_duplicate_id_is_flagged(tmp_path):
    out = run(tmp_path, "SUPERSEDED [builder h1392, verified on dev]")
    assert out.returncode == 1
    assert "VIOLATION line 1 " in out.stdout


def test_nothing_pass_and_a_named_duplicate_pass(tmp_path):
    out = run(tmp_path, "walkaud03c WAITING install run; nothing PASS yet\nSUPERSEDED [duplicate of REQ-1407]")
    assert out.returncode == 0 and out.stdout == ""
