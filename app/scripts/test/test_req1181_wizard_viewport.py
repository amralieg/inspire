import os
import subprocess
import sys

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, HERE)
from wizard_viewport_guard import violations


def test_req1181_wizard_pass_at_one_viewport_is_flagged():
    assert violations("wizard rows PASS 1280x800")


def test_req1181_wizard_pass_at_both_viewports_passes():
    assert not violations("wizard rows PASS 1440x900 and 1280x800")


def test_req1181_cli_exit_code(tmp_path):
    f = tmp_path / "w.md"
    f.write_text("wizard PASS 1440x900\n")
    assert subprocess.run([sys.executable, os.path.join(HERE, "wizard_viewport_guard.py"), str(f)], capture_output=True).returncode == 1
