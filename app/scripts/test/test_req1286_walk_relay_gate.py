import os
import subprocess
import sys

SCRIPT = os.path.join(os.path.dirname(__file__), "..", "walk_relay_gate.py")


def run(tmp_path, report, *extra):
    f = tmp_path / "report.txt"
    f.write_text(report)
    return subprocess.run([sys.executable, SCRIPT, "--report", str(f), *extra], capture_output=True, text=True)


def test_a_fail_row_without_an_issue_row_is_flagged(tmp_path):
    iss = tmp_path / "issues.txt"
    iss.write_text("REQ-472\n")
    out = run(tmp_path, "walkdevE: REQ-473 PASS; REQ-472 FAIL live; REQ-474 FAIL live", "--issues", str(iss))
    assert out.returncode == 1
    assert "VIOLATION REQ-474 " in out.stdout and "REQ-472" not in out.stdout and "REQ-473" not in out.stdout


def test_every_fail_row_with_an_issue_row_passes(tmp_path):
    iss = tmp_path / "issues.txt"
    iss.write_text("REQ-472\nREQ-474\n")
    out = run(tmp_path, "walkdevE: REQ-473 PASS; REQ-472 FAIL live; REQ-474 FAIL live", "--issues", str(iss))
    assert out.returncode == 0 and out.stdout == ""
