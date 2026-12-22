import os
import subprocess
import sys

SCRIPT = os.path.join(os.path.dirname(__file__), "..", "wizard_walk_pass_gate.py")


def run(tmp_path, report, *extra):
    f = tmp_path / "report.txt"
    f.write_text(report)
    return subprocess.run([sys.executable, SCRIPT, "--report", str(f), *extra], capture_output=True, text=True)


def test_a_wizard_pass_missing_a_viewport_or_cleanup_is_flagged(tmp_path):
    out = run(tmp_path, "fixw05links4 DONE: wizard W03-W09 PASS at 1440x900, cleanup done")
    assert out.returncode == 1
    assert "VIOLATION 1280x800 " in out.stdout and "1440x900" not in out.stdout and "cleanup" not in out.stdout
    out = run(tmp_path, "wizard W03-W09 PASS at 1440x900 and 1280x800")
    assert out.returncode == 1 and "VIOLATION cleanup " in out.stdout


def test_a_complete_wizard_pass_passes(tmp_path):
    out = run(tmp_path, "fixw05links4 DONE: wizard W03-W09 PASS at 1440x900 and 1280x800, cleanup done")
    assert out.returncode == 0 and out.stdout == ""
