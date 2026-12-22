import os
import subprocess
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))


def run(text):
    return subprocess.run(["bash", "app/scripts/premerge-check.sh"], cwd=ROOT, input=text, capture_output=True, text=True,
                          env={**os.environ, "RELAY_FILE": "/dev/stdin", "PATH": os.environ["PATH"]})


def test_all_rules_reject_bad_relay_text():
    r = subprocess.run([sys.executable, "app/scripts/relay_check.py", "all"], cwd=ROOT, input="no code change", capture_output=True, text=True)
    assert r.returncode == 1 and "VIOLATION req1141" in r.stdout


def test_all_rules_accept_clean_text():
    r = subprocess.run([sys.executable, "app/scripts/relay_check.py", "all"], cwd=ROOT, input="nothing to report", capture_output=True, text=True)
    assert r.returncode == 0
