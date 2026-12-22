import os
import subprocess
import sys

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, HERE)
from cleanup_order_guard import violations

BAD = "D-33 deletes the fixture\nwalk620d read R01-R04"
GOOD = "walk620d read R01-R04\nD-33 deletes the fixture"


def test_req1296_bad_is_flagged():
    assert violations(BAD)


def test_req1296_good_passes():
    assert not violations(GOOD)


def test_req1296_cli_exit_code(tmp_path):
    f = tmp_path / "w.md"
    f.write_text(BAD + "\n")
    assert subprocess.run([sys.executable, os.path.join(HERE, "cleanup_order_guard.py"), str(f)], capture_output=True).returncode == 1
    f.write_text(GOOD + "\n")
    assert subprocess.run([sys.executable, os.path.join(HERE, "cleanup_order_guard.py"), str(f)], capture_output=True).returncode == 0
