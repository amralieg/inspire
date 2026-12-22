import os
import subprocess
import sys

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, HERE)
from signed_in_walk_guard import violations


def test_req1180_blocked_for_no_signed_in_browser_is_flagged():
    assert len(violations("walk634q BLOCKED: R03/R04 dashboard UI cannot open with the service principal bearer, needs a signed-in browser")) == 1


def test_req1180_walked_row_passes():
    assert not violations("R03 PASS 1440x900 run 123456789012")


def test_req1180_cli_exit_code(tmp_path):
    f = tmp_path / "w.md"
    f.write_text("R04 BLOCKED no signed-in browser\n")
    assert subprocess.run([sys.executable, os.path.join(HERE, "signed_in_walk_guard.py"), str(f)], capture_output=True).returncode == 1
