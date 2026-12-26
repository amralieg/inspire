import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from layout_viewport_guard import violations

GUARD = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "layout_viewport_guard.py")


def test_req1170_layout_walked_at_one_viewport_is_flagged():
    assert violations("REQ-1170 layout kpi PASS at 1440x900")


def test_req1170_layout_walked_at_both_viewports_passes():
    assert not violations("REQ-1170 layout kpi PASS at 1440x900 and 1280x800")


def test_req1170_cli_exit_code(tmp_path):
    f = tmp_path / "w.md"
    f.write_text("layout kpi PASS 1440x900\n")
    assert subprocess.run([sys.executable, GUARD, str(f)], capture_output=True).returncode == 1
    f.write_text("layout kpi PASS 1440x900 1280x800\n")
    assert subprocess.run([sys.executable, GUARD, str(f)], capture_output=True).returncode == 0
