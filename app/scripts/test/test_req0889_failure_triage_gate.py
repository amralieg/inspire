import json
import os
import subprocess
import sys

SCRIPT = os.path.join(os.path.dirname(__file__), "..", "failure_triage_gate.py")


def run(tmp_path, report, *extra):
    f = tmp_path / "in.json"
    f.write_text(json.dumps(report))
    return subprocess.run([sys.executable, SCRIPT, "--failures", str(f), *extra], capture_output=True, text=True)


def test_an_untriaged_failure_and_a_rerun_without_a_fix_are_flagged(tmp_path):
    out = run(tmp_path, {"failures": [{"id": "f1", "fix_commit": "", "defect_id": "", "rerun_without_fix": False},
                                      {"id": "f2", "fix_commit": "abc", "defect_id": "", "rerun_without_fix": True},
                                      {"id": "f3", "fix_commit": "", "defect_id": "D-9", "rerun_without_fix": False}]})
    assert out.returncode == 1
    assert "VIOLATION f1 " in out.stdout and "VIOLATION f2 " in out.stdout
    assert "f3" not in out.stdout


def test_triaged_failures_without_blind_reruns_pass(tmp_path):
    out = run(tmp_path, {"failures": [{"id": "f3", "fix_commit": "", "defect_id": "D-9", "rerun_without_fix": False}]})
    assert out.returncode == 0 and out.stdout == ""
