import os
import subprocess
import sys

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, HERE)
from walk_screenshot_guard import violations


def test_req1189_pass_without_screenshot_is_flagged():
    assert violations("R03 PASS 1440x900 1280x800")


def test_req1189_pass_with_both_viewports_and_screenshots_passes():
    assert not violations("R04 PASS 1440x900 1280x800 screenshot r04.png")


def test_req1189_cli_exit_code(tmp_path):
    f = tmp_path / "w.md"
    f.write_text("R03 PASS 1440x900\n")
    assert subprocess.run([sys.executable, os.path.join(HERE, "walk_screenshot_guard.py"), str(f)], capture_output=True).returncode == 1
