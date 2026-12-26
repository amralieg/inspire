import pathlib
import subprocess
import sys


ROOT = pathlib.Path(__file__).resolve().parents[4]


def test_req701_public_ledger_and_working_guide_are_masked():
    result = subprocess.run(
        [sys.executable, str(ROOT / "app" / "scripts" / "ledger_publish.py"), "--check"],
        cwd=ROOT,
        capture_output=True,
        text=True,
    )
    assert result.returncode == 0, result.stdout + result.stderr
