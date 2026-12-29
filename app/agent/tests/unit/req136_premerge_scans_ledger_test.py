import pathlib
import subprocess
import sys

REPO = pathlib.Path(__file__).resolve().parents[4]
APP = REPO / "app"


def test_premerge_check_runs_the_ledger_leak_scan():
    lines = (APP / "scripts" / "premerge-check.sh").read_text(encoding="utf-8").splitlines()
    assert "python3 scripts/ledger_publish.py --check" in [l.strip() for l in lines]


def test_published_ledger_passes_the_leak_scan():
    done = subprocess.run([sys.executable, str(APP / "scripts" / "ledger_publish.py"), "--check"], cwd=APP, capture_output=True, text=True)
    assert done.returncode == 0, done.stdout
