import os
import subprocess
import sys

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, HERE)
from walk_unresolved_guard import violations

BAD = "walkinst3 R37 not yet PASS/FAIL"
GOOD = "walkinst3 R37 PASS 1440x900 1280x800"


def test_req1135_bad_is_flagged():
    assert violations(BAD)


def test_req1135_good_passes():
    assert not violations(GOOD)


def test_req1135_cli_exit_code(tmp_path):
    f = tmp_path / "w.md"
    f.write_text(BAD + "\n")
    assert subprocess.run([sys.executable, os.path.join(HERE, "walk_unresolved_guard.py"), str(f)], capture_output=True).returncode == 1
    f.write_text(GOOD + "\n")
    assert subprocess.run([sys.executable, os.path.join(HERE, "walk_unresolved_guard.py"), str(f)], capture_output=True).returncode == 0
