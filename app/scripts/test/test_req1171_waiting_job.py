import os
import subprocess
import sys

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, HERE)
from waiting_job_guard import violations


def test_req1171_waiting_without_wake_is_flagged():
    assert violations("WAITING 123456789012 REQ-045 still BLOCKED until that job ends")


def test_req1171_waiting_with_run_and_waitfor_passes():
    assert not violations("WAITING 123456789012 REQ-045 still BLOCKED until that job ends (waitfor.py armed)")


def test_req1171_cli_exit_code(tmp_path):
    f = tmp_path / "w.md"
    f.write_text("WAITING REQ-045 BLOCKED\n")
    assert subprocess.run([sys.executable, os.path.join(HERE, "waiting_job_guard.py"), str(f)], capture_output=True).returncode == 1
