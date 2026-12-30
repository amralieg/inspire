import os
import subprocess
import sys

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, HERE)
from walk_revoke_order_guard import violations


def test_req1164_revoke_after_run_start_is_flagged():
    assert violations("run started 09:35Z\nrevoke SELECT on customers 09:40Z")


def test_req1164_revoke_before_run_start_passes():
    assert not violations("revoke SELECT on customers 09:30Z\nrun started 09:35Z")


def test_req1164_cli_exit_code(tmp_path):
    f = tmp_path / "w.md"
    f.write_text("run started 09:35Z\nrevoked 09:40Z\n")
    assert subprocess.run([sys.executable, os.path.join(HERE, "walk_revoke_order_guard.py"), str(f)], capture_output=True).returncode == 1
