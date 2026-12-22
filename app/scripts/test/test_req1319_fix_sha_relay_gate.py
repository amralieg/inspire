import os
import subprocess
import sys

SCRIPT = os.path.join(os.path.dirname(__file__), "..", "fix_sha_relay_gate.py")


def run(tmp_path, report, *extra):
    f = tmp_path / "report.txt"
    f.write_text(report)
    return subprocess.run([sys.executable, SCRIPT, "--report", str(f), *extra], capture_output=True, text=True)


def test_record_close_fix_without_a_commit_sha_is_flagged(tmp_path):
    out = run(tmp_path, "fix406permb DONE relay: record, close, fix REQ-408 schema grants")
    assert out.returncode == 1
    assert "VIOLATION line 1 " in out.stdout


def test_record_close_fix_with_a_commit_sha_passes(tmp_path):
    out = run(tmp_path, "fix406permb DONE relay: record, close, fix REQ-408 schema grants at 6ccc75a3d")
    assert out.returncode == 0 and out.stdout == ""
