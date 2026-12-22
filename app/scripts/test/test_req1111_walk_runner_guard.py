import os
import subprocess
import sys

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, HERE)
from walk_runner_guard import violations

BAD = "I01 REQ-506 not walked: builder used an Arclet browser, no renderer"
GOOD = "I01 REQ-506 re-dispatch on the serverless walk runner"


def test_req1111_bad_is_flagged():
    assert violations(BAD)


def test_req1111_good_passes():
    assert not violations(GOOD)


def test_req1111_cli_exit_code(tmp_path):
    f = tmp_path / "w.md"
    f.write_text(BAD + "\n")
    assert subprocess.run([sys.executable, os.path.join(HERE, "walk_runner_guard.py"), str(f)], capture_output=True).returncode == 1
    f.write_text(GOOD + "\n")
    assert subprocess.run([sys.executable, os.path.join(HERE, "walk_runner_guard.py"), str(f)], capture_output=True).returncode == 0
