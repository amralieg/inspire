import json
import os
import subprocess
import sys

SCRIPT = os.path.join(os.path.dirname(__file__), "..", "missed_grant_issue_gate.py")


def run(tmp_path, report, *extra):
    f = tmp_path / "in.json"
    f.write_text(json.dumps(report))
    return subprocess.run([sys.executable, SCRIPT, "--recurrences", str(f), *extra], capture_output=True, text=True)


def test_a_recurrence_without_an_issue_row_or_with_a_bad_severity_is_flagged(tmp_path):
    out = run(tmp_path, {"recurrences": [{"id": "r1", "issue_row": "", "severity": "High"},
                                         {"id": "r2", "issue_row": "I-4", "severity": "Urgent"},
                                         {"id": "r3", "issue_row": "I-5", "severity": "Very Low"}]})
    assert out.returncode == 1
    assert "VIOLATION r1 " in out.stdout and "VIOLATION r2 " in out.stdout
    assert "r3" not in out.stdout


def test_recurrences_with_an_issue_row_and_a_valid_severity_pass(tmp_path):
    out = run(tmp_path, {"recurrences": [{"id": "r3", "issue_row": "I-5", "severity": "Critical"}]})
    assert out.returncode == 0 and out.stdout == ""
