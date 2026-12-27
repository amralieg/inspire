import pathlib
import subprocess
import sys

TESTS = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "test"


def test_REQ1342_D44_script_unittests_pass():
    mods = ["test_conduct_check", "test_merge_decided_tests_guard", "test_aud_premerge_wired"]
    r = subprocess.run([sys.executable, "-m", "unittest", *mods], cwd=TESTS, capture_output=True, text=True)
    assert r.returncode == 0, r.stderr[-2000:]
