import os
import subprocess
import sys

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, HERE)
from decision_default_guard import violations

BAD = "WAITING run asks coordinator to decide continue or take over"
GOOD = "WAITING run asks coordinator to decide; default: continue (recommended)"


def test_req1128_bad_is_flagged():
    assert violations(BAD)


def test_req1128_good_passes():
    assert not violations(GOOD)


def test_req1128_cli_exit_code(tmp_path):
    f = tmp_path / "w.md"
    f.write_text(BAD + "\n")
    assert subprocess.run([sys.executable, os.path.join(HERE, "decision_default_guard.py"), str(f)], capture_output=True).returncode == 1
    f.write_text(GOOD + "\n")
    assert subprocess.run([sys.executable, os.path.join(HERE, "decision_default_guard.py"), str(f)], capture_output=True).returncode == 0
