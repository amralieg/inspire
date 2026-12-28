import os
import subprocess
import sys

from _samebytes import first_difference

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
APP = os.path.dirname(ROOT)


def test_app_and_agent_inspire_lib_are_the_same_file():
    with open(os.path.join(APP, "inspire_lib.py"), "rb") as a, open(os.path.join(ROOT, "agent", "inspire_lib.py"), "rb") as b:
        diff = first_difference(a.read(), b.read())
        assert not diff, diff


def test_notebook_and_asset_pins_match_the_repo():
    done = subprocess.run([sys.executable, os.path.join(ROOT, "agent", "app_shell", "embed.py"), "check"], cwd=ROOT, capture_output=True, text=True, timeout=240)
    assert done.returncode == 0, done.stderr[-800:]
