import os
import subprocess
import sys

TESTS = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "scripts", "test")


def test_must_keep_every_scripts_test_green_in_the_py_suite():
    r = subprocess.run([sys.executable, "-m", "unittest", "discover", "-p", "test_*.py"], cwd=TESTS, capture_output=True, text=True)
    assert r.returncode == 0, r.stderr[-2000:]
